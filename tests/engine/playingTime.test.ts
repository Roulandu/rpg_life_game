import { expect, it } from 'vitest'
import { careerAction, careerOffers, foreignOffers, signAbroad } from '../../src/engine'
import { returnLoan } from '../../src/engine/transfers'
import { simulateUserFixture } from '../../src/engine/match'
import { finalizeLiveMatch } from '../../src/engine/matchFinalize'
import { createLeaguesAndClubs } from '../../src/world'
import { getRelationshipByRole } from '../../src/engine/relationships'
import { exportWorld, importWorld } from '../../src/db'
import { ATTR_KEYS, type WorldState } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

function signed(loan = false) {
  const w = readyWorld(42)
  const offer = careerOffers(w).find(o => o.loan === loan)!
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeTruthy()
  return w
}

function match(w: WorldState, week: number) {
  const fixture = Object.values(w.fixtures).find(f => f.week === week && [f.homeId, f.awayId].includes(w.clubId))!
  w.week = week
  return simulateUserFixture(w, fixture)
}

it('伤停和体能不足顺延，健康落选六场后只补偿一次，重载不重发', () => {
  const w = signed()
  const player = w.players[w.playerId]
  expect(w.office!.playingTime).toMatchObject({ games: 0, minutes: 0, clubId: w.clubId })
  player.injury = { kind: '扭伤', severity: 1, daysLeft: 10 }
  match(w, 1)
  player.injury = null
  player.fitness = 25
  match(w, 2)
  expect(w.office!.playingTime!.games).toBe(0)
  for (const key of ATTR_KEYS) player.attributes[key] = 15
  player.fitness = 95
  const balance = w.finance.balance
  for (let week = 3; week <= 7; week++) expect(match(w, week).userPlayed).toBe(false)
  const loaded = importWorld(exportWorld(w))
  const coach = getRelationshipByRole(loaded, 'coach')!
  const tension = coach.tension
  match(loaded, 8)
  finalizeLiveMatch(loaded)
  match(loaded, 9)
  expect(loaded.office!.playingTime).toMatchObject({ games: 6, minutes: 0 })
  expect(coach.tension).toBeGreaterThan(tension)
  expect(loaded.finance.balance).toBe(balance + player.contract.wageWeekly * 2)
  expect(loaded.finance.ledger.filter(e => e.label === '出场承诺违约补偿')).toHaveLength(1)
  expect(loaded.news.filter(n => n.title === '球队未兑现出场承诺')).toHaveLength(1)
})

it('按实际分钟达标，杯赛不会占用考核场次', () => {
  const w = signed()
  const player = w.players[w.playerId]
  const one = Object.values(w.fixtures).find(f => f.week === 1 && [f.homeId, f.awayId].includes(w.clubId))!
  one.competitionId = 'cup:ENG'
  match(w, 1)
  expect(w.office!.playingTime?.games).toBe(0)
  let minutes = 0
  for (let week = 2; week <= 7; week++) {
    player.injury = null
    player.fitness = 100
    minutes += match(w, week).userMinutes
  }
  expect(minutes).toBeGreaterThanOrEqual(270)
  expect(w.office!.playingTime).toMatchObject({ games: 6, minutes })
  expect(w.news.filter(n => n.title === '球队兑现出场承诺')).toHaveLength(1)
  expect(w.finance.ledger.some(e => e.label === '出场承诺违约补偿')).toBe(false)
})

it('跨国加盟后只跟踪新队，租借提前结束停止考核', () => {
  const w = readyWorld(42)
  const o = foreignOffers(w)[0]
  signAbroad(w, o.id, createLeaguesAndClubs(w.seed + w.season, o.clubId))
  expect(w.office!.playingTime?.clubId).toBe(o.clubId)
  const loan = signed(true)
  expect(loan.office!.playingTime?.clubId).toBe(loan.clubId)
  expect(returnLoan(loan)).toBeTruthy()
  expect(loan.office!.playingTime).toBeUndefined()
})