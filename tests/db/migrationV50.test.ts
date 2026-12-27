import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { advanceWeek } from '../../src/engine/turn'
import { PLAN } from '../fixtures/matchday'
import { saveV49 } from '../fixtures/saveV49'

it('v49 不回填虚构用球，重复迁移不丢球，拒绝重复、逆序及与当场不符的进球', () => {
  const old = importWorld(exportWorld(saveV49()))
  expect(old.office!.matchBalls).toEqual([])
  const w = advanceWeek(old, PLAN).world
  careerSteps.find(step => step.from === 50)!.run(w)
  const balls = w.office!.matchBalls!
  expect(importWorld(exportWorld(w)).office!.matchBalls).toHaveLength(1)
  balls.push(balls[0])
  expect(() => importWorld(exportWorld(w))).toThrow()
  balls.pop()
  balls[0].goals[0].minute++
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.lastMatch = null
  balls[0].goals[0].minute = 89
  expect(() => importWorld(exportWorld(w))).toThrow()
  balls[0].goals.pop()
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('收藏必须完整且与原赛报一致，拒绝自助攻、比分越界和未来比赛', () => {
  const w = advanceWeek(importWorld(exportWorld(saveV49())), PLAN).world
  const balls = w.office!.matchBalls!
  const original = structuredClone(balls[0])
  function reject() {
    expect(() => importWorld(exportWorld(w))).toThrow(/纪念用球/)
    balls[0] = structuredClone(original)
  }
  balls[0].goals[0].assistId = w.playerId
  reject()
  delete balls[0].goals[0].assist
  reject()
  balls[0].game.week = w.week + 1
  reject()
  balls[0].game.opponent = '未知球队'
  reject()
  balls[0].goals[2].scored = 7
  reject()
  balls[0].goals[2].scored = 3
  reject()
  w.lastMatch!.userGoals++
  reject()
  w.lastMatch!.userGoals--
  Reflect.deleteProperty(w.lastMatch!, 'events')
  reject()
  delete w.office!.matchBalls
  expect(() => importWorld(exportWorld(w))).toThrow(/纪念用球/)
})
