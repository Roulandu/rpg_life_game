import { expect, it, vi } from 'vitest'
import { browserHttp, nativeHttp } from '../../src/platform'

const post = vi.hoisted(() => vi.fn())
vi.mock('@capacitor/core', async original => ({
  ...await original<typeof import('@capacitor/core')>(), CapacitorHttp: { post },
}))

it('原生 HTTP 取消不启动新请求，等待时取消则丢弃迟到响应', async () => {
  const abort = new AbortController()
  const input = { url: 'https://model.invalid', headers: {}, body: '{}', signal: abort.signal }
  let finish!: () => void
  post.mockReturnValueOnce(new Promise(resolve => { finish = () => resolve({ status: 200, data: '迟到' }) }))
  const pending = nativeHttp.send(input)
  abort.abort()
  finish()
  await expect(pending).rejects.toMatchObject({ kind: 'cancelled', retryable: false })
  await expect(nativeHttp.send(input)).rejects.toMatchObject({ kind: 'cancelled' })
  expect(post).toHaveBeenCalledTimes(1)
})

it('原生端口不提供流式：stream 缺省即能力缺失', () => {
  expect(nativeHttp.stream).toBeUndefined()
})

it('浏览器流式按分片回调并可中途取消，非 2xx 整段回读不回调', async () => {
  const originalFetch = globalThis.fetch
  const chunks = ['data: {"a":1}\n\n', 'data: [DONE]\n\n']
  let enqueue!: (value: string) => void
  let body!: ReadableStream<Uint8Array>
  globalThis.fetch = vi.fn(async (_url: string, init?: { signal?: AbortSignal }) => {
    body = new ReadableStream<Uint8Array>({
      start(controller) {
        enqueue = value => controller.enqueue(new TextEncoder().encode(value))
        init?.signal?.addEventListener('abort', () => {
          controller.error(new Error('AbortError'))
        }, { once: true })
      },
    })
    return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
  }) as unknown as typeof fetch
  const seen: string[] = []
  const abort = new AbortController()
  const pending = browserHttp.stream!(
    { url: 'https://model.invalid', headers: {}, body: '{}', signal: abort.signal },
    text => seen.push(text),
  )
  await vi.waitFor(() => expect(typeof enqueue).toBe('function'))
  enqueue(chunks[0]!)
  await vi.waitFor(() => expect(seen.length).toBe(1))
  abort.abort()
  await expect(pending).rejects.toMatchObject({ kind: 'cancelled' })
  globalThis.fetch = originalFetch
})

it('浏览器流式非 2xx 返回完整文本，不触发分片回调', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = vi.fn(async () =>
    new Response('{"error":"boom"}', { status: 429 })) as unknown as typeof fetch
  const seen: string[] = []
  const response = await browserHttp.stream!(
    { url: 'https://model.invalid', headers: {}, body: '{}' },
    text => seen.push(text),
  )
  expect(response.status).toBe(429)
  expect(response.bodyText).toContain('boom')
  expect(seen).toEqual([])
  globalThis.fetch = originalFetch
})
