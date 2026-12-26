import { expect, it, vi } from 'vitest'

const add = vi.hoisted(() => vi.fn())
vi.mock('@capacitor/app', () => ({ App: { addListener: add } }))
vi.mock('../../src/platform/native', () => ({ isNativePlatform: () => true }))

it('Android 退后台保存，清理后忽略迟到事件并移除原生监听', async () => {
  const { watchBackground } = await import('../../src/platform/lifecycle')
  const remove = vi.fn().mockResolvedValue(undefined)
  const notify = vi.fn()
  add.mockResolvedValue({ remove })
  const stop = watchBackground(notify)
  const [event, listener] = add.mock.calls[0]
  expect(event).toBe('appStateChange')
  listener({ isActive: true })
  listener({ isActive: false })
  stop()
  listener({ isActive: false })
  await vi.waitFor(() => expect(remove).toHaveBeenCalledTimes(1))
  expect(notify).toHaveBeenCalledTimes(1)
})
