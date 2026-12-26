import { expect, it, vi } from 'vitest'
import { nativeHttp } from '../../src/platform'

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