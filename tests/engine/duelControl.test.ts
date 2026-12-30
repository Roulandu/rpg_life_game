import { expect, it } from 'vitest'
import { resolveKeyMoment } from '../../src/engine'
import { sequenceView, talentChoices, touchTarget } from '../../src/domain'
import { exportWorld, importWorld } from '../../src/db'
import { playToKeyMoments } from '../fixtures/matchday'
import { computeUserRating } from '../../src/engine/matchUser'
import { createRng } from '../../src/lib'

it('实战触球落点需要合法，首次命中能重放，第二步可觉醒', () => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  const key = 'seq:1:dribble'
  const { x, y } = touchTarget(m, key)
  expect(resolveKeyMoment(world, m.id, key + '@101,0')).toBeNull()
  expect(resolveKeyMoment(world, m.id, key + '@' + x + ',' + y + '!')).toBeNull()
  expect(resolveKeyMoment(world, m.id, key + '@' + x + ',' + y)).toBe(report)
  const next = importWorld(exportWorld(world))
  const forged = structuredClone(next)
  forged.lastMatch!.keyMoments![0].duel!.burst = 999
  expect(() => importWorld(exportWorld(forged))).toThrow()
  const after = next.lastMatch!.keyMoments![0]
  expect(sequenceView(after)?.history[0]).toContain('精准')
  expect(sequenceView(after)?.charged).toBe(true)
  const option = sequenceView(after)!.options[0]
  const pos = touchTarget(after, option.id)
  const fitness = next.players[next.playerId].fitness
  expect(resolveKeyMoment(next, m.id, option.id + '@' + pos.x + ',' + pos.y + '!')).toBeTruthy()
  expect(next.players[next.playerId].fitness).toBe(fitness - 4)
  expect(importWorld(exportWorld(next)).lastMatch).toEqual(next.lastMatch)
})

it('同种子三种不同天赋可重现', () => {
  expect(new Set(talentChoices(42)).size).toBe(3)
  expect(talentChoices(42)).toEqual(talentChoices(42))
})

it('替补首秀扳平不会按出场分钟抹掉进球和关键回合的贡献', () => {
  const { world } = playToKeyMoments()
  const rate = (goals: number) => computeUserRating({
    user: world.players[world.playerId], goals, assists: 0, goalsFor: 1, goalsAgainst: 1,
    minutes: 22, played: true, rng: createRng(42), keyMomentDelta: goals * 0.7,
  })!
  expect(rate(1) - rate(0)).toBeGreaterThan(1.4)
})
