import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { allMoves, sequenceView } from '../../src/domain'
import { roleCredit } from '../../src/engine/growthReport'
import { finalizeLiveMatch } from '../../src/engine/matchFinalize'
import { autoResolveKeyMoments } from '../../src/engine/keyMoments'
import { playToKeyMoments, readyWorld, PLAN } from '../fixtures/matchday'
import { startWeek } from '../../src/engine/turn'

it('真实终场只记一次经验、评分和天赋进度，重载不重复给奖励', () => {
  const { world, report } = playToKeyMoments()
  const p = world.players[world.playerId]
  const before = p.lifetimeExp
  autoResolveKeyMoments(world)
  finalizeLiveMatch(world)
  const result = world.office?.growth?.last
  expect(result?.fixture).toBe(report.fixtureId)
  expect(result?.exp).toBe(p.lifetimeExp - before)
  const copy = importWorld(exportWorld(world))
  finalizeLiveMatch(copy)
  expect(copy.office?.growth).toEqual(world.office?.growth)
  expect(copy.players[copy.playerId].exp).toBe(p.exp)
})

it('建号的核心踢法和学会的传球绝技进入实战，三次高光能打开进化路线', () => {
  const w = readyWorld()
  expect(w.office?.growth?.core).toBe('technician')
  w.office!.growth!.stars = 3
  const p = w.players[w.playerId]
  const move = allMoves().find(m => m.positions.includes('MID') && m.family === 'passing')!
  p.moves = [{ moveId: move.id, level: 3, progress: 0 }]
  const first = startWeek(w, PLAN).world.lastMatch!.keyMoments![0]
  expect(first.duel?.field?.style?.rank).toBeGreaterThanOrEqual(3)
  expect(sequenceView(first)?.options.some(o => o.labelZh.includes(move.nameZh))).toBe(true)
})

it.each([
  ['GK', 'save', '关键扑救'], ['CB', 'clearance', '拦截解围'],
  ['CM', 'throughBall', '创造机会'], ['ST', 'oneOnOne', '终结进攻'],
] as const)('%s 的位置贡献只统计成功事实，不因替补减值', (position, kind, title) => {
  const { world, report } = playToKeyMoments()
  const p = world.players[world.playerId]
  p.position = position
  const m = report.keyMoments![0]
  m.kind = kind
  report.userMinutes = 5
  report.keyMoments = [m]
  expect(roleCredit(p, report).bonus).toBe(0)
  m.outcome = { optionId: 'shot', success: true, goal: position === 'ST', assist: false,
    textZh: title, ratingDelta: 0, moraleDelta: 0, coachDelta: 0 }
  expect(roleCredit(p, report)).toEqual({ role: title + ' × 1', bonus: 0.2 })
})
