import { beforeEach, expect, it, vi } from 'vitest'
import { createDaySlice } from '../../src/store/daySlice'
import { clearStore } from '../fixtures/storeHarness'
import { advanceLiveMatch, resolveKeyMoment } from '../../src/engine'
import { startWeek } from '../../src/engine/turn'
import { PLAN, readyWorld } from '../fixtures/matchday'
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

it('职业谈心以存档回执确认，保存中不能重复操作或推进，切档不覆盖新回执', async () => {
  const game = useGameStore
  const world = readyWorld()
  const id = Object.values(world.relationships).find(p => p.role === 'family')!.id
  for (const switched of [false, true]) {
    game.setState({ world, busy: false, saveId: 'office', notice: null })
    let finish!: () => void
    vi.mocked(saveWorld).mockImplementationOnce(async next => {
      await new Promise<void>(done => { finish = done })
      return summarizeWorld(next, 'office')
    })
    const pending = game.getState().actOnCareer({ type: 'visit', id })
    try {
      expect(game.getState().busy).toBe(true)
      expect(game.getState().world).toBe(world)
      expect(game.getState().notice).toBeNull()
      expect(await game.getState().actOnCareer({ type: 'sponsor' })).toBe(false)
      expect(await game.getState().advanceDay()).toBeNull()
      if (switched) game.setState({ world: readyWorld(2), saveId: 'new', busy: false, notice: '新存档' })
    } finally {
      finish()
      await pending
    }
    expect(game.getState().busy).toBe(false)
    expect(game.getState().notice).toContain(switched ? '新存档' : '与家人谈心')
  }
})

it('职业操作保存失败保留结算，不报保存成功', async () => {
  useGameStore.setState({ world: readyWorld(), saveId: 'failed' })
  vi.mocked(saveWorld).mockRejectedValueOnce(new Error('存储已满'))
  await useGameStore.getState().actOnCareer({ type: 'sponsor' })
  expect(useGameStore.getState()).toMatchObject({ busy: false, error: '保存失败：存储已满', notice: null })
  expect(useGameStore.getState().world!.finance.sponsorships[0]).toBeDefined()
})

it('直播庆祝在保存前交给比赛时钟，旧回执不能将比赛分钟回拨', async () => {
  const world = startWeek(readyWorld(1), PLAN).world
  const report = advanceLiveMatch(world)!
  resolveKeyMoment(world, report.keyMoments![0].id, 'shoot', { advance: false })
  const game = useGameStore
  game.setState({ world, saveId: 'live' })
  let finish!: () => void
  vi.mocked(saveWorld).mockImplementationOnce(async next => {
    await new Promise<void>(resolve => { finish = resolve })
    return summarizeWorld(next, 'live')
  })
  const task = game.getState().actOnCareer({ type: 'celebrate', style: 'passion', index: 0, fixture: report.fixtureId })
  const live = game.getState().world!
  try {
    expect(live.lastMatch!.goals[0].celebration?.style).toBe('passion')
    live.lastMatch!.currentMinute++
    game.setState({ world: { ...live } })
  } finally {
    finish()
    await task
  }
  expect(game.getState().world!.lastMatch!.currentMinute).toBe(report.currentMinute + 1)
})
