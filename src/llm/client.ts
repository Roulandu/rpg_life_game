import { makeTransport } from './retry'
import {
  adapterFor,
  assertConfig,
  runToolTask,
  sendWithRetry,
  type CallToolOptions,
} from './turns'
import { streamToolTurn } from './stream'
import { LlmError, describeLlmError, type LlmConfig, type StructuredResult } from './types'
import type { NormalizedTurn } from './providers/common'

export type { CallToolOptions } from './turns'

function turnToStructured(turn: NormalizedTurn, toolName: string): StructuredResult {
  const call =
    turn.calls.find(item => item.name === toolName) ??
    turn.calls.find(item => !item.name) ??
    turn.calls[0]
  const input = call?.args ?? turn.contentInput
  if (!input || typeof input !== 'object') {
    throw new LlmError('invalid', '响应里没有 submit 工具调用')
  }
  return { input, text: turn.text, usage: turn.usage, model: turn.model }
}

export async function callStructuredTool(options: CallToolOptions): Promise<StructuredResult> {
  if (options.queries) return runToolTask(options)
  assertConfig(options.config, options.apiKey)
  const adapter = adapterFor(options.config)
  const transport = makeTransport(options.config)
  const useStream = Boolean(options.stream) && transport.canStream
  if (useStream) {
    const turn = await streamToolTurn(
      adapter,
      transport,
      { ...adapter.buildToolRequest({ ...options, stream: true }), signal: options.signal },
      { field: options.textField, onText: options.onText },
    )
    return turnToStructured(turn, options.tool.name)
  }
  const response = await sendWithRetry(transport, { ...adapter.buildToolRequest(options), signal: options.signal })
  return adapter.parseToolResponse(response.bodyText, options.tool.name)
}

export interface ConnectionTestResult {
  ok: boolean
  message: string
  latencyMs: number
  model: string | null
}

export async function testLlmConnection(config: LlmConfig, apiKey: string): Promise<ConnectionTestResult> {
  const started = Date.now()
  try {
    assertConfig(config, apiKey)
    const adapter = adapterFor(config)
    const transport = makeTransport(config)
    const response = await sendWithRetry(transport, adapter.buildTestRequest(config, apiKey))
    const parsed = adapter.parseTestResponse(response.bodyText)
    const via = transport.kind === 'native' ? 'Android 原生 HTTP' : '浏览器直连'
    return {
      ok: true,
      message: `连接成功（${via}，${Date.now() - started} ms）${parsed.model ? ` · ${parsed.model}` : ''}`,
      latencyMs: Date.now() - started,
      model: parsed.model,
    }
  } catch (error) {
    return {
      ok: false,
      message: describeLlmError(error),
      latencyMs: Date.now() - started,
      model: null,
    }
  }
}
