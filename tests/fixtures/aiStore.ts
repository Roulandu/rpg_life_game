// AI store 测试的共享夹具：Key/client 的浅替换工厂与「对当前世界跑一次周报」的入口。
// vi.mock 本体必须留在测试文件顶层（hoisting），这里只收敛两处一模一样的工厂体。
import { vi } from 'vitest'
import { narrateTurn } from '../../src/store/aiActions'
import { useGameStore } from '../../src/store/gameStore'
import type { TurnResult } from '../../src/engine'

export function keyStoreMock(original: unknown) {
  return { ...(original as object), getLoadedApiKey: () => 'test-key' }
}

export function clientMock(original: unknown) {
  return { ...(original as object), callStructuredTool: vi.fn() }
}

export const state = useGameStore.getState

export async function narrateCurrent(): Promise<void> {
  const world = state().world!
  const input: TurnResult = {
    world, match: null, event: null, live: false, seasonTransition: null,
    seasonPlayed: world.season, weekPlayed: world.week,
  }
  await narrateTurn(useGameStore.setState, state, input)
}
