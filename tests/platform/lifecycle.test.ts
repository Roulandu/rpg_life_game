import { expect, it, vi } from 'vitest'
import { loadLargeText, saveLargeText, watchBackground } from '../../src/platform'

it('后台保存通知只在隐藏时触发，释放后不重入', () => {
  const save = vi.fn()
  const watcher = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  const stop = watchBackground(save)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(save).not.toHaveBeenCalled()
  watcher.mockReturnValue('hidden')
  document.dispatchEvent(new Event('visibilitychange'))
  stop()
  document.dispatchEvent(new Event('visibilitychange'))
  expect(save).toHaveBeenCalledTimes(1)
  watcher.mockRestore()
})

it('大字体偏好按设备保存，切换后可恢复', () => {
  saveLargeText(true)
  expect(loadLargeText()).toBe(true)
  saveLargeText(false)
  expect(loadLargeText()).toBe(false)
})
