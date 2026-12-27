import { traitLevel, type WorldState } from '../../src/domain'
import { applyBehavior, recordBehavior } from '../../src/engine/behavior'
import { rollUserMatchEvents } from '../../src/engine/matchUser'
import { createRng } from '../../src/lib'
import { expect, it, vi } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { resolveKeyMoment } from '../../src/engine/keyMoments'
import { finalizeLiveMatch } from '../../src/engine/matchFinalize'
import { playToKeyMoments } from '../fixtures/matchday'

function style(solo: boolean) {
  const { world, report } = playToKeyMoments()
  for (const m of report.keyMoments!) {
    const choice = m.options.find(o => solo ? o.goalOnSuccess : o.assistOnSuccess)
    resolveKeyMoment(world, m.id, choice?.id ?? m.defaultOptionId)
  }
  finalizeLiveMatch(world)
  finalizeLiveMatch(world)
  return world
}

it('同一场比赛走单干或组织分支，终场只成长一次，初始特质保留', () => {
  const a = style(true)
  const b = style(false)
  const first = a.office!.behavior!
  const second = b.office!.behavior!
  expect(first?.appearances).toBe(1)
  expect(first.points.solo).toBeGreaterThan(second.points.solo)
  expect(second.points.creator).toBeGreaterThan(first.points.creator)
  expect(a.players[a.playerId].traits).toEqual(b.players[b.playerId].traits)
  expect(importWorld(exportWorld(b)).office!.behavior).toEqual(second)
})

function next(w: WorldState, i: number, injury = false) {
  const report = w.lastMatch!
  report.fixtureId = 'game:' + i
  recordBehavior(w, report, injury)
}

it('风格形成、增强、转化及淡出，未出场不累计，重复终场幂等', () => {
  const w = style(true)
  const b = w.office!.behavior!
  const mate = Object.values(w.relationships).find(r => r.role === 'teammate')!
  mate.trust = 80
  for (let i = 2; i <= 6; i++) next(w, i)
  expect(traitLevel(b, 'solo')).toBe(3)
  expect(mate.trust).toBeLessThan(80)
  next(w, 6)
  expect(b.appearances).toBe(6)
  w.lastMatch = style(false).lastMatch
  next(w, 7)
  next(w, 8)
  expect(b.points.solo).toBe(0)
  expect(traitLevel(b, 'creator')).toBe(1)
  expect(b.changes).toContain('独狼 → 中场指挥官')
  const report = w.lastMatch!
  report.userPlayed = false
  next(w, 9)
  expect(b.appearances).toBe(8)
  report.userPlayed = true
  report.keyMoments = []
  next(w, 10)
  expect(b.points.creator).toBe(5)
  expect(traitLevel(b, 'creator')).toBe(0)
  expect(b.changes.length).toBeLessThanOrEqual(6)
})

it('末轮落后时亲自扳平和助攻，触发五项特质并影响信任，先领先再被逼平不算逆境', () => {
  const w = style(true)
  const b = w.office!.behavior!
  const report = w.lastMatch!
  const coach = Object.values(w.relationships).find(r => r.role === 'coach')!
  const mate = Object.values(w.relationships).find(r => r.role === 'teammate')!
  coach.trust = mate.trust = 50
  report.week = w.totalWeeks
  const side = report.homeId === w.clubId ? 'home' : 'away'
  const their = side === 'home' ? 'away' : 'home'
  report.goals = [
    { side: their, scorerId: 'opponent', scorerName: '对手', minute: 18 },
    { side, scorerId: w.playerId, scorerName: '本人', minute: 82, isUser: true },
    { side, scorerId: 'team', scorerName: '队友', minute: 87, isUserAssist: true },
  ]
  report.userGoals = report.userAssists = 1
  report.keyMoments = []
  for (let i = 2; i <= 4; i++) next(w, i, i === 4)
  for (const k of ['big', 'late', 'fragile', 'leader', 'rally'] as const) expect(traitLevel(b, k)).toBeGreaterThan(0)
  expect(coach.trust).toBeGreaterThan(50)
  expect(mate.trust).toBeGreaterThan(50)
  report.goals = [{ ...report.goals[1], minute: 5 }, report.goals[0]]
  const previous = b.points.rally
  next(w, 5)
  expect(b.points.rally).toBe(previous)
})

it('禁区进球形成特质，下一场概率展示实际叠加，伤病风险随等级变化', () => {
  const w = style(true)
  const b = w.office!.behavior!
  expect(b.points.fox).toBe(3)
  next(w, 2, true)
  expect(traitLevel(b, 'fox')).toBe(1)
  const { report } = playToKeyMoments()
  report.week = w.totalWeeks
  const m = report.keyMoments![0]
  m.minute = 82
  b.points.big = b.points.late = 6
  const o = m.options.find(option => option.goalOnSuccess)!
  const hold = m.options.find(option => option.id === 'hold')!
  const fixed = hold.successChance
  const base = o.successChance
  applyBehavior(w, report)
  expect(hold.successChance).toBe(fixed)
  expect(o.successChance).toBeCloseTo(Math.min(0.97, base + 0.09))
  expect(o.successBasisZh).toMatch(/大场面先生.*终场杀手.*禁区之狐.*独狼/)
  const rng = createRng(123)
  const chance = vi.spyOn(rng, 'chance').mockReturnValue(false)
  rollUserMatchEvents(w, w.players[w.playerId], report, rng)
  const risk = chance.mock.calls[1][0]
  b.points.fragile = 0
  chance.mockClear()
  rollUserMatchEvents(w, w.players[w.playerId], report, rng)
  expect(risk).toBeCloseTo(chance.mock.calls[1][0] * 1.1)
})
