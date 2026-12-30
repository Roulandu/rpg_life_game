import { expect, it } from 'vitest'
import { overall, sequenceView, touchTarget, type WorldState } from '../../src/domain'
import { playDay, resolveKeyMoment } from '../../src/engine'
import { generateWorld } from '../../src/world'
import { TEST_NOW, testOptions } from '../fixtures/career'

function aim(world: WorldState) {
  for (const m of world.lastMatch?.keyMoments ?? []) {
    for (let step = 0; step < 4 && !m.outcome; step++) {
      const view = sequenceView(m)
      const option = view?.options[0]
      if (!option || !m.duel) break
      const { x, y } = touchTarget(m, option.id)
      const id = option.id + '@' + x + ',' + y + (view.charged ? '!' : '')
      if (!resolveKeyMoment(world, m.id, id)) break
    }
  }
}

function career(years: number, manual: boolean) {
  const world = generateWorld(testOptions(manual ? { seed: 42, position: 'ST' } : { seed: 2026, position: 'GK' }), TEST_NOW)
  const p = world.players[world.playerId]
  const scores: number[] = []
  for (let year = 0; year < years; year++) {
    const season = world.season
    while (world.season === season && !world.retired) {
      world.weekPlan.training = p.fitness < 60 ? 'recovery' : 'technical'
      if (playDay(world, { autoResolve: !manual }).live) {
        aim(world)
        playDay(world, { autoResolve: true })
      }
    }
    scores.push(overall(p))
  }
  return scores
}

it('低起点门将正常训练在第 2 季崭露头角，第 4 季站稳主力，第 5 季进入世界级', () => {
  const scores = career(5, false)
  expect(scores[1]).toBeGreaterThanOrEqual(60)
  expect(scores[3]).toBeGreaterThanOrEqual(75)
  expect(scores[3]).toBeLessThan(85)
  expect(scores[4]).toBeGreaterThanOrEqual(85)
}, 60000)

it('持续精准手操和觉醒可在第三季提前跨过世界级门槛', () => {
  const scores = career(3, true)
  expect(scores[0]).toBeLessThan(85)
  expect(scores[2]).toBeGreaterThanOrEqual(85)
}, 60000)
