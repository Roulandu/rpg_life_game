import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { sequenceView, type WorldState } from '../../src/domain'
import { observe, prepareDefense } from '../../src/engine/scouting'
import { startWeek } from '../../src/engine/turn'
import { autoResolveKeyMoments, finalizeMatchday, resolveKeyMoment } from '../../src/engine/keyMoments'
import { PLAN, readyWorld } from '../fixtures/matchday'

function kickoff(bias: number): WorldState {
  const w = readyWorld()
  w.office!.scouting = ['a', 'b'].map(match => ({ match, shots: 2 + bias, passes: 2 - bias }))
  return startWeek(w, PLAN).world
}

it('相同开局锁定对手针对性防守，单干受限时传球获得空当，定位球不变', () => {
  const [a, b, c] = [1, 0, -1].map(n => kickoff(n).lastMatch!.keyMoments!)
  const shot = [a, b, c].map(ms => ms[0].options.find(o => o.id === 'shoot')!.successChance)
  const pass = [a, b, c].map(ms => ms[0].options.find(o => o.id === 'square')!.successChance)
  expect(shot[0]).toBeLessThan(shot[1])
  expect(shot[1]).toBeLessThan(shot[2])
  expect(pass[0]).toBeGreaterThan(pass[1])
  expect(pass[1]).toBeGreaterThan(pass[2])
  expect(a[0].options[0].successBasisZh).toContain('针对防守')
  expect(a[0].options[1].successBasisZh).toContain('防线空当')
  expect(a[0].roll).toBe(c[0].roll)
  expect(a.filter(m => ['penalty', 'freeKick'].includes(m.kind))).toEqual(b.filter(m => ['penalty', 'freeKick'].includes(m.kind)))
})

it('连续攻防的传切也能利用空当，段中读档不重复叠加，异常偏移被拒绝', () => {
  const w = kickoff(1)
  const m = w.lastMatch!.keyMoments![0]
  const neutral = sequenceView(kickoff(0).lastMatch!.keyMoments![0])!
  const view = sequenceView(m)!
  expect(view.options[0].successChance).toBeLessThan(neutral.options[0].successChance)
  expect(view.options[1].successChance).toBeGreaterThan(neutral.options[1].successChance)
  resolveKeyMoment(w, m.id, view.options[1].id)
  expect(sequenceView(importWorld(exportWorld(w)).lastMatch!.keyMoments![0])).toEqual(sequenceView(m))
  m.scout = 100
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('只记录实际出场的运动战，终场去重，五场后淘汰最旧样本', () => {
  const w = kickoff(0)
  w.office!.scouting = Array.from({ length: 5 }, (_, i) => ({ match: 'm' + i, shots: 0, passes: 0 }))
  for (const m of w.lastMatch!.keyMoments!) {
    const option = m.options.find(o => o.goalOnSuccess) ?? m.options.find(o => o.assistOnSuccess)
    resolveKeyMoment(w, m.id, option?.id ?? m.defaultOptionId)
  }
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  finalizeMatchday(w)
  const list = importWorld(exportWorld(w)).office!.scouting!
  expect(list).toHaveLength(5)
  expect(list[0]).toMatchObject({ shots: 2, passes: 2 })
  expect(list.at(-1)!.match).toBe('m3')
})

it('未出场和未结束不产生观察，恢复开场不叠加，不能删掉对手的针对性防守', () => {
  const w = kickoff(1)
  const report = w.lastMatch!
  observe(w, report)
  observe(w, { ...report, status: 'final', userPlayed: false })
  expect(w.office!.scouting).toHaveLength(2)
  const before = structuredClone(report.keyMoments)
  prepareDefense(w, report)
  expect(report.keyMoments).toEqual(before)
  delete report.keyMoments![0].scout
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('黄金连线也受封锁传球影响，极端概率不会因边界发生反向调整', () => {
  const w = kickoff(-1)
  const report = w.lastMatch!
  const m = report.keyMoments![0]
  delete m.scout
  const duo = { ...m.options[1], id: 'duo:1', successChance: 0.55 }
  const low = { ...duo, successChance: 0.04 }
  const high = { ...m.options[0], successChance: 0.99 }
  m.options = [duo, low, high]
  prepareDefense(w, report)
  expect(duo.successChance).toBeLessThan(0.55)
  expect(low.successChance).toBe(0.04)
  expect(high.successChance).toBe(0.99)
})
