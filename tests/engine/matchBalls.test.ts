import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, foreignOffers, signAbroad } from '../../src/engine'
import { awardMatchBall } from '../../src/engine/matchBalls'
import { advanceWeek, startWeek } from '../../src/engine/turn'
import { createLeaguesAndClubs } from '../../src/world'
import { PLAN, readyWorld } from '../fixtures/matchday'

it('同场可同时换球衣与获得纪念球，重入不多发，跨国读档仍能重温', () => {
  const w = advanceWeek(readyWorld(93), PLAN).world
  const balls = w.office!.matchBalls!
  const ball = structuredClone(balls[0])
  const offer = w.office!.souvenirs!.offer!
  expect(careerAction(w, { type: 'swapShirt', game: offer.game.id, id: offer.options[0].id })).toBeTruthy()
  awardMatchBall(w, w.lastMatch!, ball.game)
  expect(balls).toHaveLength(1)
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  const next = importWorld(exportWorld(w))
  expect(next.office!.matchBalls).toEqual([ball])
  expect(careerAction(next, { type: 'remember', id: 'ball:' + ball.game.id })).toBeTruthy()
})

it('两球无奖励，直播和伪造总数不发放，同分钟四球记录仍完整', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  const m = w.lastMatch!
  const game = w.office!.souvenirs!.offer!.game
  expect(w.office!.matchBalls).toEqual([])
  awardMatchBall(w, { ...m, userGoals: 3 }, game)
  const last = m.goals.filter(g => g.isUser).at(-1)!
  m.goals.push({ ...last, minute: 89 }, { ...last, minute: 89, celebration: { style: 'passion' } })
  m.userGoals = m.homeGoals = game.scored = 4
  awardMatchBall(w, { ...m, status: 'live' }, game)
  expect(w.office!.matchBalls).toHaveLength(0)
  awardMatchBall(w, m, game)
  expect(w.office!.matchBalls![0].goals.map(g => g.scored)).toEqual([1, 2, 3, 4])
  expect(w.office!.matchBalls![0].goals[3].play).toContain('激情庆祝')
  expect(startWeek(readyWorld(93), PLAN).world.office!.matchBalls).toEqual([])
})
