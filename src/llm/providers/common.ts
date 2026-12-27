import type { HttpRequest } from '../transport'
import { LlmError, type LlmConfig, type LlmUsage, type StructuredResult } from '../types'

export interface ToolSpec {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface ToolRequestInput {
  config: LlmConfig
  apiKey: string
  system: string
  user: string
  tool: ToolSpec
  maxTokens: number
  /** 与非流式请求唯一差别是这条开关；解析端对两种响应都能处理。 */
  stream?: boolean
}

export interface ProviderAdapter {
  buildToolRequest(input: ToolRequestInput): HttpRequest
  parseToolResponse(bodyText: string, toolName: string): StructuredResult
  buildTestRequest(config: LlmConfig, apiKey: string): HttpRequest
  parseTestResponse(bodyText: string): { model: string | null }
  buildTurnsRequest(input: TurnsRequestInput): HttpRequest
  parseTurnsResponse(bodyText: string): NormalizedTurn
  /** 解析一条 SSE data 负载；不是 JSON 或无法识别时返回空对象。 */
  streamEvent(data: string): StreamFragments
}

/** 已校验的查询调用，供适配器回放助手轮次。 */
export interface TurnCall {
  id: string
  name: string
  args: Record<string, unknown>
}

/** 提供商无关的对话轮次；适配器负责渲染成各自的线格式。 */
export type TurnStep =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; calls: TurnCall[] }
  | { role: 'result'; callId: string; content: string }

export interface TurnsRequestInput {
  config: LlmConfig
  apiKey: string
  system: string
  steps: TurnStep[]
  tools: ToolSpec[]
  forceTool: string | null
  maxTokens: number
  /** 为 true 时请求带各协议的流式开关；传输层不支持时由调用方自行退回非流式。 */
  stream?: boolean
}

export interface NormalizedCall {
  id?: string
  name?: string
  args: unknown
}

export interface NormalizedTurn {
  calls: NormalizedCall[]
  text: string
  /** 纯文本内容里解析出的 JSON 对象，兼容不发包工具调用的旧服务。 */
  contentInput?: unknown
  usage: LlmUsage
  model: string | null
}

/** SSE 单条事件归一化后的增量碎片；字段缺省表示该事件不携带这类信息。 */
export interface StreamFragments {
  callId?: string
  callName?: string
  argsDelta?: string
  textDelta?: string
  usage?: LlmUsage
  model?: string
}

export function parseEventJson(data: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(data) as unknown
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null
  } catch {
    return null
  }
}

export function clampTemperature(value: number | undefined, max: number): number {
  if (!Number.isFinite(value)) return Math.min(0.85, max)
  return Math.max(0, Math.min(max, value as number))
}

export function parseJsonObject(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try {
    return JSON.parse(trimmed)
  } catch {
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1))
      } catch {
        return undefined
      }
    }
    return undefined
  }
}

export function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function parseJsonBody<T>(bodyText: string): T {
  try {
    return JSON.parse(bodyText) as T
  } catch {
    throw new LlmError('invalid', '供应商返回了非 JSON 响应')
  }
}

export function usageFrom(promptTokens: unknown, completionTokens: unknown): LlmUsage {
  return {
    promptTokens: numberOrZero(promptTokens),
    completionTokens: numberOrZero(completionTokens),
  }
}

/** 连接测试用最小请求：两个 Provider 只差请求体字段，骨架一致。 */
export function pingTestRequest(
  url: string,
  headers: Record<string, string>,
  fields: Record<string, unknown>,
): HttpRequest {
  return {
    url,
    headers,
    body: JSON.stringify({ ...fields, messages: [{ role: 'user', content: 'ping' }] }),
    timeoutMs: 20_000,
  }
}

export function parseModelOnly(bodyText: string): { model: string | null } {
  try {
    const data = JSON.parse(bodyText) as { model?: string }
    return { model: data.model ?? null }
  } catch {
    return { model: null }
  }
}
