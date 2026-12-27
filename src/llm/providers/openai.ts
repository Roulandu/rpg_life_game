import type { HttpRequest } from '../transport'
import { LlmError, type LlmConfig, type StructuredResult } from '../types'
import {
  clampTemperature,
  parseJsonObject,
  parseJsonBody,
  parseModelOnly,
  pingTestRequest,
  usageFrom,
  type NormalizedCall,
  type NormalizedTurn,
  type ProviderAdapter,
  type StreamFragments,
  type ToolRequestInput,
  type ToolSpec,
  type TurnStep,
  type TurnsRequestInput,
} from './common'
import { parseEventJson } from './common'

interface OpenAiMessage {
  content?: string | null
  tool_calls?: { id?: string; type?: string; function?: { name?: string; arguments?: string } }[]
  function_call?: { name?: string; arguments?: string }
}

interface OpenAiResponse {
  model?: string
  choices?: { message?: OpenAiMessage }[]
  usage?: { prompt_tokens?: number; completion_tokens?: number }
}

function endpoint(config: LlmConfig): string {
  let base = (config.baseUrl?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '')
  if (base.endsWith('/chat/completions')) base = base.slice(0, -'/chat/completions'.length)
  return `${base}/chat/completions`
}

function headers(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  }
}

function tokenField(config: LlmConfig, maxTokens: number): Record<string, number> {
  return { [config.tokenParam === 'max_completion_tokens' ? 'max_completion_tokens' : 'max_tokens']: maxTokens }
}

function renderTurnStep(step: TurnStep): Record<string, unknown> {
  if (step.role === 'user') return { role: 'user', content: step.text }
  if (step.role === 'result') return { role: 'tool', tool_call_id: step.callId, content: step.content }
  return {
    role: 'assistant',
    content: step.text || null,
    tool_calls: step.calls.map(call => ({
      id: call.id,
      type: 'function',
      function: { name: call.name, arguments: JSON.stringify(call.args) },
    })),
  }
}

function normalizeOpenAiCalls(message: OpenAiMessage | undefined): NormalizedCall[] {
  const rawCalls: NonNullable<OpenAiMessage['tool_calls']> =
    Array.isArray(message?.tool_calls)
      ? message.tool_calls
      : message?.function_call
        ? [{ function: message.function_call }]
        : []
  const calls: NormalizedCall[] = []
  for (const item of rawCalls) {
    const fn = item?.function
    if (!fn || typeof fn.name !== 'string') continue
    calls.push({
      id: typeof item?.id === 'string' ? item.id : undefined,
      name: fn.name,
      args: typeof fn.arguments === 'string' ? parseJsonObject(fn.arguments) : fn.arguments,
    })
  }
  return calls
}

interface RequestArgs {
  config: LlmConfig
  apiKey: string
  messages: unknown[]
  tools: ToolSpec[]
  toolChoice: unknown
  maxTokens: number
  extra?: Record<string, unknown>
}

function requestWithTools({ config, apiKey, messages, tools, toolChoice, maxTokens, extra = {} }: RequestArgs): HttpRequest {
  return {
    url: endpoint(config),
    headers: headers(apiKey),
    body: JSON.stringify({
      model: config.model,
      messages,
      tools: tools.map(tool => ({
        type: 'function',
        function: { name: tool.name, description: tool.description, parameters: tool.parameters },
      })),
      tool_choice: toolChoice,
      temperature: clampTemperature(config.temperature, 2),
      ...tokenField(config, maxTokens),
      ...extra,
    }),
  }
}

function messageAndText(data: OpenAiResponse) {
  const message = data?.choices?.[0]?.message
  const text = typeof message?.content === 'string' ? message.content : ''
  return { message, text }
}

function responseUsage(data: OpenAiResponse) {
  return usageFrom(data.usage?.prompt_tokens, data.usage?.completion_tokens)
}

export const openAiAdapter: ProviderAdapter = {
  buildToolRequest({ config, apiKey, system, user, tool, maxTokens, stream }: ToolRequestInput): HttpRequest {
    return requestWithTools({
      config,
      apiKey,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      tools: [tool],
      toolChoice: { type: 'function', function: { name: tool.name } },
      maxTokens,
      extra: stream ? { stream: true, stream_options: { include_usage: true } } : {},
    })
  },

  parseToolResponse(bodyText: string, toolName: string): StructuredResult {
    const data = parseJsonBody<OpenAiResponse>(bodyText)
    const { message, text } = messageAndText(data)
    const call = normalizeOpenAiCalls(message).find(item => item.name === toolName)
    if (!call && !text) throw new LlmError('invalid', '响应里没有 submit 工具调用')
    const input = call?.args ?? (text ? parseJsonObject(text) : undefined)
    if (!input || typeof input !== 'object') {
      throw new LlmError('invalid', '工具调用参数不是有效 JSON 对象')
    }
    return { input, text, usage: responseUsage(data), model: data.model ?? null }
  },

  buildTestRequest(config: LlmConfig, apiKey: string): HttpRequest {
    return pingTestRequest(endpoint(config), headers(apiKey), {
      model: config.model,
      temperature: 0,
      ...tokenField(config, 1),
    })
  },

  parseTestResponse: parseModelOnly,

  buildTurnsRequest({ config, apiKey, system, steps, tools, forceTool, maxTokens, stream }: TurnsRequestInput): HttpRequest {
    return requestWithTools({
      config,
      apiKey,
      messages: [{ role: 'system', content: system }, ...steps.map(renderTurnStep)],
      tools,
      toolChoice: forceTool ? { type: 'function', function: { name: forceTool } } : 'auto',
      maxTokens,
      extra: {
        parallel_tool_calls: false,
        ...(stream ? { stream: true, stream_options: { include_usage: true } } : {}),
      },
    })
  },

  parseTurnsResponse(bodyText: string): NormalizedTurn {
    const data = parseJsonBody<OpenAiResponse>(bodyText)
    const { message, text } = messageAndText(data)
    return {
      calls: normalizeOpenAiCalls(message),
      text,
      contentInput: text ? parseJsonObject(text) : undefined,
      usage: responseUsage(data),
      model: data.model ?? null,
    }
  },

  streamEvent(data: string): StreamFragments {
    const parsed = parseEventJson(data)
    if (!parsed) return {}
    const delta = readOpenAiDelta(parsed)
    const frag: StreamFragments = {}
    if (delta.content !== undefined) frag.textDelta = delta.content
    if (delta.args !== undefined) frag.argsDelta = delta.args
    if (delta.callId !== undefined) frag.callId = delta.callId
    if (delta.callName !== undefined) frag.callName = delta.callName
    const usage = parsed.usage as Record<string, unknown> | undefined
    if (usage) frag.usage = usageFrom(usage.prompt_tokens, usage.completion_tokens)
    if (typeof parsed.model === 'string') frag.model = parsed.model
    return frag
  },
}

function firstItem(value: unknown): Record<string, unknown> | undefined {
  return Array.isArray(value) ? value[0] as Record<string, unknown> : undefined
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function readOpenAiDelta(parsed: Record<string, unknown>) {
  const delta = firstItem(parsed.choices)?.delta as Record<string, unknown> | undefined
  const call = firstItem(delta?.tool_calls)
  const fn = call?.function as Record<string, unknown> | undefined
  return {
    content: textOf(delta?.content),
    args: textOf(fn?.arguments),
    callId: textOf(call?.id),
    callName: textOf(fn?.name),
  }
}
