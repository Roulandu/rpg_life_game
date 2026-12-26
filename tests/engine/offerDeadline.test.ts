import { expect, it } from 'vitest'
import { windowEnd } from '../../src/domain/office'
import { careerOffers } from '../../src/engine/transfers'
import { careerAction, officeDeadline } from '../../src/engine/office'
import { foreignOffers, signAbroad } from '../../src/engine/abroad'
import { createLeaguesAndClubs } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('非法周数不开放转会，常规窗口只在第 1–4 和 19–22 周', () => {
  for (const week of [-1, 0, 1.5, 5, 18, 23, 39]) expect(windowEnd(week)).toBe(0)
  expect([1, 4, 19, 22].map(windowEnd)).toEqual([4, 4, 22, 22])
})

it.each([2, 20])('第 %i 周截止日能签约，次日同窗旧编号不再生效', week => {
  const w = readyWorld(42)
  w.week = week
  w.day = 7
  const offer = careerOffers(w)[0]
  const foreign = foreignOffers(w)[0]
  expect(officeDeadline(w)).toBe(true)
  expect(offer.expiresWeek).toBe(week)
  expect(foreign.expiresWeek).toBe(week)
  const saved = importWorld(exportWorld(w))
  expect(careerAction(saved, { type: 'accept', id: offer.id })).toBeTruthy()
  expect(foreignOffers(saved)).toHaveLength(0)
  w.week++
  w.day = 1
  const before = structuredClone(w)
  expect(careerOffers(w)[0].expiresWeek).toBe(week + 2)
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeNull()
  expect(careerAction(w, { type: 'negotiate', id: offer.id })).toBeNull()
  expect(careerAction(w, { type: 'decline', id: offer.id })).toBeNull()
  const destination = createLeaguesAndClubs(w.seed + w.season, foreign.clubId)
  expect(signAbroad(w, foreign.id, destination)).toBeNull()
  expect(w).toEqual(before)
})

it.each([4, 22])('第 %i 周最后一天可跨国签约，关窗后报价全部消失', week => {
  const w = readyWorld(42)
  w.week = week
  w.day = 7
  const offer = foreignOffers(w)[0]
  expect(offer.expiresWeek).toBe(week)
  const dest = createLeaguesAndClubs(w.seed + w.season, offer.clubId)
  expect(signAbroad(structuredClone(w), offer.id, dest)).toBeTruthy()
  w.week++
  w.day = 1
  expect(foreignOffers(w)).toEqual([])
  expect(careerOffers(w)).toEqual([])
})

it('预签有效期截止季末，续约后立即失效', () => {
  const w = readyWorld()
  w.players[w.playerId].contract.endSeason = w.season
  w.week = w.totalWeeks - 3
  const offer = careerOffers(w)[0]
  expect(offer.expiresWeek).toBe(w.totalWeeks)
  w.week = w.totalWeeks
  w.day = 7
  expect(careerOffers(w)[0].id).toBe(offer.id)
  expect(careerAction(w, { type: 'renew' })).toBeTruthy()
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeNull()
})