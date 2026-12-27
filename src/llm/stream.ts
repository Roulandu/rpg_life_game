// 流式叙事：SSE 解析、工具参数增量拼装与「叙事字段」部分提取。
// 事实校验仍在提交后统一进行，这里只搬运字节与预览文本，不产生任何游戏事实。
import { errorFromResponse, retryAttempt } from './retry'
import type { HttpRequest, LlmTransport } from './transport'
import {
  parseJsonObject,
  type NormalizedTurn,
  type ProviderAdapter,
} from './providers/common'

/** 逐块喂入网络分片，吐出以空行收束的 SSE data 负载。 */
export class SseParser {
  private buffer = ''
  private dataLines: string[] = []

  push(chunk: string): string[] {
    this.buffer += chunk.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() ?? ''
    const events: string[] = []
    for (const line of lines) {
      if (!line) {
        if (this.dataLines.length) {
          events.push(this.dataLines.join('\n'))
          this.dataLines = []
        }
        continue
      }
      if (!line.startsWith('data:')) continue
      const value = line.slice(5)
      this.dataLines.push(value.startsWith(' ') ? value.slice(1) : value)
    }
    return events
  }
}

const JSON_ESCAPES: Record<string, string> = {
  '"': '"', '\\': '\\', '/': '/', n: '\n', t: '\t', r: '\r',
}

function skipBlanks(source: string, index: number): number {
  let cursor = index
  while (cursor < source.length && (source[cursor] === ' ' || source[cursor] === '\n')) cursor += 1
  return cursor
}

/** 解析一个转义序列；转义不完整（尾部断裂）时返回 null，让前缀停在上一字符。 */
function decodeEscape(source: string, index: number): { text: string; next: number } | null {
  const next = source[index + 1]
  if (next === undefined) return null
  const simple = JSON_ESCAPES[next]
  if (simple !== undefined) return { text: simple, next: index + 2 }
  if (next !== 'u') return null
  const hex = source.slice(index + 2, index + 6)
  if (hex.length < 4) return null
  const code = Number.parseInt(hex, 16)
  if (!Number.isFinite(code)) return null
  return { text: String.fromCharCode(code), next: index + 6 }
}

/**
 * 从未完成的工具参数 JSON 里取某个字符串字段的当前前缀。
 * 只消费已闭合的转义序列；尾部残缺转义停在上一个完整字符，预览不吞字也不乱码。
 */
export function partialStringField(source: string, field: string): string | null {
  const key = `"${field}"`
  const keyIndex = source.indexOf(key)
  if (keyIndex < 0) return null
  let index = skipBlanks(source, keyIndex + key.length)
  if (source[index] !== ':') return null
  index = skipBlanks(source, index + 1)
  if (source[index] !== '"') return null
  index += 1
  let out = ''
  while (index < source.length) {
    const char = source[index]!
    if (char === '"') break
    if (char !== '\\') {
      out += char
      index += 1
      continue
    }
    const decoded = decodeEscape(source, index)
    if (!decoded) break
    out += decoded.text
    index = decoded.next
  }
  return out
}

export interface StreamTurnOptions {
  /** 预览抽取的字段名（如 narrativeZh）；缺省不回调。 */
  field?: string
  onText?: (partial: string) => void
}

function emitPreview(args: string, options: StreamTurnOptions): void {
  if (!options.field || !args || !options.onText) return
  const preview = partialStringField(args, options.field)
  if (preview) options.onText(preview)
}

export async function streamToolTurn(
  adapter: ProviderAdapter,
  transport: LlmTransport,
  request: HttpRequest,
  options: StreamTurnOptions = {},
): Promise<NormalizedTurn> {
  return retryAttempt(request.signal, async () => {
    const parser = new SseParser()
    let args = ''
    let text = ''
    let callId: string | undefined
    let callName: string | undefined
    let model: string | null = null
    let sawEvent = false
    const usage = { promptTokens: 0, completionTokens: 0 }
    const response = await transport.stream(request, chunk => {
      for (const data of parser.push(chunk)) {
        sawEvent = true
        if (data.trim() === '[DONE]') continue
        const frag = adapter.streamEvent(data)
        if (frag.argsDelta) args += frag.argsDelta
        if (frag.textDelta) text += frag.textDelta
        if (frag.callId) callId = frag.callId
        if (frag.callName) callName = frag.callName
        if (frag.model) model = frag.model
        if (frag.usage) {
          if (frag.usage.promptTokens) usage.promptTokens = frag.usage.promptTokens
          if (frag.usage.completionTokens) usage.completionTokens = frag.usage.completionTokens
        }
        emitPreview(args, options)
      }
    })
    if (response.status < 200 || response.status >= 300) throw errorFromResponse(response)
    // 兼容端点忽略 stream 开关直接回整段 JSON：没有事件就按非流式重解析。
    if (!sawEvent && !args) return adapter.parseTurnsResponse(response.bodyText)
    const turn: NormalizedTurn = { calls: [], text, usage, model }
    if (args) turn.calls = [{ id: callId, name: callName, args: parseJsonObject(args) }]
    else if (text) turn.contentInput = parseJsonObject(text)
    return turn
  })
}
