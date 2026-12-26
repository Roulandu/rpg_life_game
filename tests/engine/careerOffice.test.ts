import { expect, it } from 'vitest'
import { careerAction, careerOffers, endSeason, playDay } from '../../src/engine'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('报价可谈判，签约后只属于新队，不能同窗再次签约', () => {
  const w = readyWorld(42)
  const old = w.clubId
  const offer = careerOffers(w)[0]!
  expect(offer).toBeDefined()
  expect(careerAction(w, { type: 'negotiate', id: offer.id })).toBeTruthy()
  expect(careerOffers(w)[0].wage).toBeGreaterThan(offer.wage)
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeTruthy()
  expect(w.clubId).toBe(offer.clubId)
  expect(w.clubs[old].squadIds).not.toContain(w.playerId)
  expect(w.clubs[w.clubId].squadIds).toContain(w.playerId)
  expect(w.players[w.playerId].contract.clubId).toBe(w.clubId)
  expect(careerOffers(w)).toHaveLength(0)
  expect(importWorld(exportWorld(w))).toEqual(w)
})

it('租借期满返回母队，窗外报价和直播中操作无效', () => {
  const w = readyWorld(42)
  const old = w.clubId
  const offer = careerOffers(w).find(o => o.loan)!
  w.week = 10
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeNull()
  w.week = 1
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeTruthy()
  expect(w.clubId).not.toBe(old)
  w.day = 7
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(careerAction(w, { type: 'recall' })).toBeNull()
  playDay(w, { autoResolve: true })
  endSeason(w)
  expect(w.clubId).toBe(old)
  expect(w.clubs[old].squadIds).toContain(w.playerId)
})

it('家人互动与采访每周只能选择一项，记忆可读回', () => {
  const w = readyWorld()
  const family = Object.values(w.relationships).find(r => r.role === 'family')!
  const before = family.trust
  expect(careerAction(w, { type: 'visit', id: family.id })).toBeTruthy()
  expect(family.trust).toBeGreaterThan(before)
  expect(careerAction(w, { type: 'interview', id: 'bold' })).toBeNull()
  expect(importWorld(exportWorld(w)).office?.memories[0].person).toBe(family.id)
})

it('赞助须履约，连续缺席会解约', () => {
  const w = readyWorld()
  expect(careerAction(w, { type: 'sponsor' })).toBeTruthy()
  expect(careerAction(w, { type: 'sponsor' })).toBeNull()
  expect(careerAction(w, { type: 'shoot' })).toBeTruthy()
  expect(careerAction(w, { type: 'shoot' })).toBeNull()
  for (let i = 0; i < 12 * 7; i++) playDay(w, { autoResolve: true })
  expect(w.office?.sponsor).toBeUndefined()
})

it('车款不足不能购买，购入后有折旧和每周维护费', () => {
  const w = readyWorld()
  w.finance.balance = 0
  expect(careerAction(w, { type: 'buyCar' })).toBeNull()
  w.finance.balance = 2000000
  expect(careerAction(w, { type: 'buyCar' })).toBeTruthy()
  const price = w.office!.carValue
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  expect(w.office!.carValue).toBeLessThan(price)
  expect(w.finance.ledger.some(row => row.label.includes('养护'))).toBe(true)
})

it('仅合同末年可手动续约，不能连续加薪', () => {
  const w = readyWorld()
  const p = w.players[w.playerId]
  p.contract.endSeason = w.season
  const wage = p.contract.wageWeekly
  expect(careerAction(w, { type: 'renew' })).toBeTruthy()
  expect(p.contract.endSeason).toBe(w.season + 2)
  expect(w.finance.weeklyWage).toBe(Math.round(wage * 1.12))
  expect(careerAction(w, { type: 'renew' })).toBeNull()
})

it('回归: 报价排名改变不能把之前的租借确认变成永久转会', () => {
  const w = readyWorld()
  const [best, loan] = careerOffers(w)
  expect(loan.loan).toBe(true)
  w.clubs[best.clubId].budget = 0
  expect(careerAction(w, { type: 'accept', id: loan.id })).toBeNull()
})
