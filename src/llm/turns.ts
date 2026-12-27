// 受限多步工具查询：每次任务至多两次只读查询，串行执行，最终只接受一次提交。
// 查询只读快照，不写世界；协议违规立即终止，不做无效重试烧费用。
import { anthropicAdapter } from './providers/anthropic'
import type { NormalizedTurn, ProviderAdapter, ToolSpec, TurnStep } from './providers/common'
import { openAiAdapter } from './providers/openai'
import { errorFromResponse, makeTransport, retryAttempt } from './retry'
import { streamToolTurn } from './stream'
import type { LlmTransport } from './transport'
import {
  LlmError,
  type LlmConfig,
  type LlmUsage,
  type StructuredResult,
} from './types'

export interface QueryBudget {
  used: number
}

export interface QueryRuntime {
  tools: ToolSpec[]
  validate: (name: string, args: unknown) => { ok: true; value: Record<string, unknown> } | { ok: false; reason: string }
  run: (name: string, args: Record<string, unknown>) => Record<string, unknown>
  budget: QueryBudget
  maxPerTask: number
  onUsage?: (model: string | null, usage: LlmUsage) => void
}

export interface CallToolOptions {
  config: LlmConfig
  apiKey: string
  system: string
  user: string
  tool: ToolSpec
  maxTokens: number
  signal?: AbortSignal
  queries?: QueryRuntime
  /** 流式开关由调用方决定；传输层不支持时自动退回非流式。 */
  stream?: boolean
  /** 预览字段名与增量回调，仅流式回合触发。 */
  textField?: string
  onText?: (partial: string) => void
}

export function adapterFor(config: LlmConfig): ProviderAdapter {
  return config.provider === 'anthropic' ? anthropicAdapter : openAiAdapter
}

export function assertConfig(config: LlmConfig, apiKey: string): void {
  if (!apiKey.trim()) throw new LlmError('config', '请先在设置里填写 API Key。')
  if (!config.model.trim()) throw new LlmError('config', '请先在设置里填写模型名称。')
}

export async function sendWithRetry(
  transport: LlmTransport,
  request: Parameters<LlmTransport['send']>[0],
): Promise<{ status: number; bodyText: string }> {
  return retryAttempt(request.signal, async () => {
    const response = await transport.send(request)
    if (response.status >= 200 && response.status < 300) return response
    throw errorFromResponse(response)
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

type TurnAction =
  | { kind: 'submit'; result: StructuredResult }
  | { kind: 'query'; id?: string; name: string; args: unknown }

function classifyTurn(turn: NormalizedTurn, submitName: string): TurnAction {
  if (turn.calls.length > 1) {
    throw new LlmError('invalid', '一轮只允许调用一个工具', { fatal: true })
  }
  const call = turn.calls[0]
  if (!call) {
    if (isRecord(turn.contentInput)) {
      return { kind: 'submit', result: { input: turn.contentInput, text: turn.text, usage: turn.usage, model: turn.model } }
    }
    throw new LlmError('invalid', `响应里没有 ${submitName} 工具调用`)
  }
  const name = call.name ?? ''
  if (name === submitName) {
    if (!isRecord(call.args)) throw new LlmError('invalid', '工具调用参数不是有效 JSON 对象')
    return { kind: 'submit', result: { input: call.args, text: turn.text, usage: turn.usage, model: turn.model } }
  }
  return { kind: 'query', id: call.id, name, args: call.args }
}

interface QueryStepContext {
  queries: QueryRuntime
  left: number
  seen: Set<string>
  steps: TurnStep[]
  turn: NormalizedTurn
}

function executeQuery(query: { id?: string; name: string; args: unknown }, ctx: QueryStepContext): void {
  const { queries, left, seen, steps, turn } = ctx
  if (!queries.tools.some(tool => tool.name === query.name)) {
    throw new LlmError('invalid', `未知的工具：${query.name || '未命名'}`, { fatal: true })
  }
  if (left <= 0) {
    throw new LlmError('invalid', `每次任务最多 ${queries.maxPerTask} 次只读查询`, { fatal: true })
  }
  const callId = query.id
  if (!callId || seen.has(callId)) {
    throw new LlmError('invalid', '查询调用缺少编号或编号重复', { fatal: true })
  }
  const checked = queries.validate(query.name, query.args)
  if (!checked.ok) throw new LlmError('invalid', checked.reason, { fatal: true })

  const value = queries.run(query.name, checked.value)
  queries.budget.used += 1
  seen.add(callId)
  queries.onUsage?.(turn.model, turn.usage)
  steps.push(
    { role: 'assistant', text: turn.text, calls: [{ id: callId, name: query.name, args: checked.value }] },
    { role: 'result', callId, content: JSON.stringify(value) },
  )
}

export async function runToolTask(options: CallToolOptions): Promise<StructuredResult> {
  assertConfig(options.config, options.apiKey)
  const queries = options.queries
  if (!queries) throw new LlmError('config', '缺少只读查询上下文')
  const adapter = adapterFor(options.config)
  const transport = makeTransport(options.config)
  const steps: TurnStep[] = [{ role: 'user', text: options.user }]
  const seen = new Set<string>()

  for (;;) {
    if (options.signal?.aborted) throw new LlmError('cancelled', '已取消工具查询')
    const left = queries.maxPerTask - queries.budget.used
    const useStream = Boolean(options.stream) && transport.canStream
    const request = adapter.buildTurnsRequest({
      config: options.config,
      apiKey: options.apiKey,
      system: options.system,
      steps,
      tools: left > 0 ? [options.tool, ...queries.tools] : [options.tool],
      forceTool: left > 0 ? null : options.tool.name,
      maxTokens: options.maxTokens,
      stream: useStream,
    })
    const turn = useStream
      ? await streamToolTurn(
          adapter,
          transport,
          { ...request, signal: options.signal },
          { field: options.textField, onText: options.onText },
        )
      : adapter.parseTurnsResponse(
          (await sendWithRetry(transport, { ...request, signal: options.signal })).bodyText,
        )
    const action = classifyTurn(turn, options.tool.name)
    if (action.kind === 'submit') return action.result
    executeQuery(action, { queries, left, seen, steps, turn })
  }
}
