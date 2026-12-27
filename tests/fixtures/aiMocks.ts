// AI store 测试的 mock 替换工厂：只依赖 vitest，供 vi.mock 工厂动态引入，避免提升期的循环加载。
import { vi } from 'vitest'

export function keyStoreMock(original: unknown) {
  return { ...(original as object), getLoadedApiKey: () => 'test-key' }
}

export function clientMock(original: unknown) {
  return { ...(original as object), callStructuredTool: vi.fn() }
}
