import { beforeEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store/gameStore'
import { readyWorld } from '../fixtures/matchday'
import { clearStore } from '../fixtures/storeHarness'

beforeEach(clearStore)
const state = useGameStore.getState

it('回归: 周三比赛存档重载后跳过只走到周四，不偷跑周末', async () => {
  const world = readyWorld()
  Object.assign(world, { week: 5, day: 3 })
  useGameStore.setState({ world, saveId: 'wed' })
  expect((await state().advanceDay())?.live).toBe(true)
  await state().loadGame('wed')
  await state().skipKeyMoments()
  expect(state().world).toMatchObject({ week: 5, day: 4, pendingDayPlan: null })
  expect(state().world?.finance.ledger).toEqual(world.finance.ledger)
  await state().skipKeyMoments()
  expect(state().world?.day).toBe(4)
})

it('回归: 赛季末周报使用刚结束的赛季', async () => {
  const world = readyWorld()
  Object.assign(world, { week: world.totalWeeks, day: 7 })
  useGameStore.setState({ world, saveId: 'last' })
  await state().advanceDay()
  expect(state().lastTurn?.seasonPlayed).toBe(world.season)
  expect(state().world?.season).toBe(world.season + 1)
})

it('回归: 快进取消不提交部分世界', async () => {
  const world = readyWorld()
  useGameStore.setState({ world, saveId: 'cancel' })
  const running = state().advanceToNextEvent()
  state().cancelFastForward()
  expect(await running).toBeNull()
  expect(state().world).toBe(world)
  expect(state().busy).toBe(false)
})
