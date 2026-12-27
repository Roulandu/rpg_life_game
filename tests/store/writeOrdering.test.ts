import { beforeEach, expect, it, vi } from 'vitest'
import { createDaySlice } from '../../src/store/daySlice'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'
import { useGameStore } from '../../src/store/gameStore'
import { saveWorld, summarizeWorld } from '../../src/db'

vi.mock('../../src/db', async original => ({
  ...await original<typeof import('../../src/db')>(),
  saveWorld: vi.fn(),
}))

beforeEach(clearStore)

it('回归: 延迟保存的回执不会把活动存档切回旧生涯', async () => {
  const w = readyWorld()
  const game = useGameStore
  game.setState({ world: w, saveId: 'first' })
  let finish!: () => void
  vi.mocked(saveWorld).mockImplementationOnce(async () => {
    await new Promise<void>(resolve => { finish = resolve })
    return summarizeWorld(w, 'first')
  })
  const saving = game.getState().advanceDay()
  const other = readyWorld(121)
  game.setState({ world: other, saveId: 'second' })
  finish()
  await saving
  expect(game.getState().saveId).toBe('second')
  expect(game.getState().world).toBe(other)
})

it.each(['advanceDay', 'advanceToNextEvent'] as const)('%s 保存完成前保持忙态并拒绝二次推进', async method => {
  const game = useGameStore
  const world = readyWorld(42)
  game.setState({ world, saveId: 'slow' })
  const day = createDaySlice(game.setState, game.getState, game)
  let finish!: () => void
  const started = new Promise<void>(resolve => {
    vi.mocked(saveWorld).mockImplementationOnce(async next => {
      await new Promise<void>(done => { finish = done; resolve() })
      return summarizeWorld(next, 'slow')
    })
  })
  const pending = day[method]()
  await started
  try {
    expect(game.getState().busy).toBe(true)
    expect(await day.advanceDay()).toBeNull()
  } finally {
    finish()
    await pending
  }
  expect(game.getState().busy).toBe(false)
  expect(game.getState().world).not.toBe(world)
})

it('写入失败后保留当天结算，显示错误并解除锁定', async () => {
  useGameStore.setState({ world: readyWorld(42), saveId: 'full' })
  vi.mocked(saveWorld).mockRejectedValueOnce(new Error('无法落盘'))
  await useGameStore.getState().advanceDay()
  expect(useGameStore.getState()).toMatchObject({ busy: false, error: '保存失败：无法落盘', world: { day: 2 } })
})
