// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { SseParser, partialStringField } from '../../src/llm/stream'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { narrateWeek } from '../../src/llm/generate'
import { readyWorld } from '../fixtures/matchday'

const server = setupServer()
const base = 'https://model.invalid/v1'
const openAiUrl = `${base}/chat/completions`
const anthropicUrl = `${base}/messages`
const WEEK = { headlineZh: '训练周', narrativeZh: '第一段。第二段。' }

const streamSettings = {
  provider: 'openai', baseUrl: base, model: 'fixture',
  narrativeDensity: 'standard', streamNarrative: true,
} as const

function splitChunks(text: string, size: number): string[] {
  const out: string[] = []
  for (let index = 0; index < text.length; index += size) out.push(text.slice(index, index + size))
  return out
}

function sseResponse(events: unknown[], chunkSize = 11, delayMs = 0) {
  const encoder = new TextEncoder()
  const frames = events.map(event => `data: ${typeof event === 'string' ? event : JSON.stringify(event)}\n\n`)
  const bytes = frames.map(frame => encoder.encode(frame))
  let streamIndex = 0
  let byteIndex = 0
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (delayMs && streamIndex > 0) await new Promise(resolve => setTimeout(resolve, delayMs))
      if (streamIndex >= bytes.length) {
        controller.close()
        return
      }
      const current = bytes[streamIndex]!
      const end = Math.min(byteIndex + chunkSize, current.length)
      controller.enqueue(current.slice(byteIndex, end))
      byteIndex = end
      if (byteIndex >= current.length) {
        streamIndex += 1
        byteIndex = 0
      }
    },
  })
  return new HttpResponse(stream, { headers: { 'Content-Type': 'text/event-stream' } })
}

function openAiToolEvents(argsJson: string) {
  const parts = splitChunks(argsJson, 7)
  return [
    { choices: [{ delta: { tool_calls: [{ index: 0, id: 'call_1', function: { name: 'submit_week', arguments: '' } }] } }] },
    ...parts.map(part => ({ choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: part } }] } }] })),
    { choices: [{ delta: {}, finish_reason: 'tool_calls' }] },
    { choices: [], usage: { prompt_tokens: 900, completion_tokens: 300 } },
    '[DONE]',
  ]
}

function anthropicToolEvents(argsJson: string) {
  const parts = splitChunks(argsJson, 9)
  return [
    { type: 'message_start', message: { model: 'claude-fixture', usage: { input_tokens: 800 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 'tu_1', name: 'submit_week' } },
    ...parts.map(part => ({ type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: part } })),
    { type: 'content_block_stop' },
    { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 210 } },
    { type: 'message_stop' },
  ]
}

function weekInput() {
  const world = readyWorld(42)
  Object.assign(world.settings, { aiMode: 'llm' })
  return {
    world, match: null, event: null,
    seasonPlayed: world.season, weekPlayed: world.week, apiKey: 'fixture',
  }
}

function expectPrefixes(values: string[], final: string): void {
  expect(values.length).toBeGreaterThanOrEqual(2)
  expect(values.at(-1)).toBe(final)
  for (let index = 1; index < values.length; index += 1) {
    expect(values[index].startsWith(values[index - 1]!)).toBe(true)
  }
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('X04 两协议流式拼装', () => {
  it('OpenAI 兼容流：逐段回填叙事字段，最终仍走工具校验', async () => {
    let body: Record<string, unknown> = {}
    const texts: string[] = []
    server.use(http.post(openAiUrl, async ({ request }) => {
      body = await request.json() as Record<string, unknown>
      return sseResponse(openAiToolEvents(JSON.stringify(WEEK)))
    }))

    const result = await narrateWeek({
      ...weekInput(),
      settings: streamSettings,
      onNarrative: partial => texts.push(partial),
    })

    expect(body.stream).toBe(true)
    expect(result.narrative.body).toBe(WEEK.narrativeZh)
    expect(result.narrative.headline).toBe(WEEK.headlineZh)
    expect(result.usage).toEqual({ promptTokens: 900, completionTokens: 300 })
    expectPrefixes(texts, WEEK.narrativeZh)
  })
  it('Anthropic 流：input_json_delta 拼接后与直连结果一致', async () => {
    let body: Record<string, unknown> = {}
    const texts: string[] = []
    server.use(http.post(anthropicUrl, async ({ request }) => {
      body = await request.json() as Record<string, unknown>
      return sseResponse(anthropicToolEvents(JSON.stringify(WEEK)))
    }))

    const result = await narrateWeek({
      ...weekInput(),
      settings: { ...streamSettings, provider: 'anthropic' },
      onNarrative: partial => texts.push(partial),
    })

    expect(body.stream).toBe(true)
    expect(result.narrative.body).toBe(WEEK.narrativeZh)
    expect(result.usage).toEqual({ promptTokens: 800, completionTokens: 210 })
    expect(result.model).toBe('claude-fixture')
    expectPrefixes(texts, WEEK.narrativeZh)
  })
})

describe('X04 流式开关与取消', () => {
  it('开关关闭时请求不带 stream，也不回调增量', async () => {
    let body: Record<string, unknown> = {}
    const texts: string[] = []
    server.use(http.post(openAiUrl, async ({ request }) => {
      body = await request.json() as Record<string, unknown>
      return HttpResponse.json({
        choices: [{ message: { tool_calls: [{ function: { name: 'submit_week', arguments: JSON.stringify(WEEK) } }] } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      })
    }))

    const result = await narrateWeek({
      ...weekInput(),
      settings: { ...streamSettings, streamNarrative: false },
      onNarrative: partial => texts.push(partial),
    })

    expect(body.stream).toBeUndefined()
    expect(result.narrative.body).toBe(WEEK.narrativeZh)
    expect(texts).toEqual([])
  })

  it('流式中途取消：按取消终止，迟到内容不落账', async () => {
    const args = JSON.stringify(WEEK)
    const controller = new AbortController()
    const texts: string[] = []
    server.use(http.post(openAiUrl, () => sseResponse(openAiToolEvents(args), 220, 40)))

    const pending = narrateWeek({
      ...weekInput(),
      settings: streamSettings,
      signal: controller.signal,
      onNarrative: partial => texts.push(partial),
    })

    const rejected = expect(pending).rejects.toMatchObject({ kind: 'cancelled' })
    await vi.waitFor(() => expect(texts.length).toBeGreaterThan(0), { interval: 5 })
    expect(texts.length).toBeGreaterThan(0)
    controller.abort()
    await rejected
  })
})

describe('X04 流式解析原语', () => {
  it('SSE 解析跨网络分片重组事件，忽略注释与心跳', () => {
    const parser = new SseParser()
    expect(parser.push('data: {"a":')).toEqual([])
    expect(parser.push('1}\r\n\r\n: keep-alive\r\n\r\n')).toEqual(['{"a":1}'])
    expect(parser.push('data: 多行\ndata: 一事件\n\n')).toEqual(['多行\n一事件'])
    expect(parser.push('data: [DONE]\n\n')).toEqual(['[DONE]'])
  })

  it('部分 JSON 提取保留换行与 unicode 转义，尾部残转义不吞字', () => {
    const source = '{"headlineZh":"训" ,"narrativeZh":"第一段。\\n第二段'
    expect(partialStringField(source, 'headlineZh')).toBe('训')
    expect(partialStringField(source, 'narrativeZh')).toBe('第一段。\n第二段')
    expect(partialStringField(source + '\\', 'narrativeZh')).toBe('第一段。\n第二段')
    expect(partialStringField(source + '\\u6bb5', 'narrativeZh')).toBe('第一段。\n第二段段')
    expect(partialStringField('{"narrativeZh":"完",', 'narrativeZh')).toBe('完')
    expect(partialStringField('{"other":"x"}', 'narrativeZh')).toBeNull()
    expect(partialStringField('{"narrativeZh":', 'narrativeZh')).toBeNull()
  })
})
