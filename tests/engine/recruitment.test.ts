import { expect, it } from 'vitest'
import { careerAction } from '../../src/engine'
import { careerOffers } from '../../src/engine/transfers'
import { foreignOffers, signAbroad } from '../../src/engine/abroad'
import { createLeaguesAndClubs } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('工资预算不足时拒绝原报价，恰好够用时不允许超预算还价', () => {
  const w = readyWorld(42)
  const offer = careerOffers(w)[0]
  const club = w.clubs[offer.clubId]
  club.wageBudget = offer.wage * w.totalWeeks + offer.bonus - 1
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeNull()
  club.wageBudget++
  expect(careerOffers(w)).toContainEqual(expect.objectContaining({ id: offer.id, canNegotiate: false }))
  expect(careerAction(w, { type: 'negotiate', id: offer.id })).toBeNull()
  expect(w.office!.counter).toEqual({})
  const before = club.budget
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeTruthy()
  expect(club.budget).toBe(before - offer.fee)
})

it('转会费不足一周工资的球队不能以极低价格签下球员', () => {
  const w = readyWorld()
  for (const club of Object.values(w.clubs)) club.budget = 1
  expect(careerOffers(w).filter(o => !o.loan)).toHaveLength(0)
})

it('空缺、满编和过度拥挤改变报价，缺口与预算说明在读档后保持一致', () => {
  const w = readyWorld()
  const user = w.players[w.playerId]
  const club = w.clubs[careerOffers(w)[0].clubId]
  const original = club.squadIds.map(id => w.players[id])
  for (const p of original) p.position = user.position
  expect(careerOffers(w).some(o => o.clubId === club.id)).toBe(false)
  for (const p of original) p.position = 'GK'
  const offer = careerOffers(w)[0]
  expect(offer.clubId).toBe(club.id)
  expect(offer.fit).toMatchObject({ rivals: 0, need: '急需补强', estimated: false })
  expect(careerOffers(importWorld(exportWorld(w)))).toEqual(careerOffers(w))
})

it('海外签约前复核真实转会费和薪资上限，拒绝时不改任何生涯事实', () => {
  const w = readyWorld(42)
  const offer = foreignOffers(w)[0]
  const destination = createLeaguesAndClubs(w.seed + w.season, offer.clubId)
  const club = destination.clubs[offer.clubId]
  const before = structuredClone(w)
  club.budget = offer.fee - 1
  expect(signAbroad(w, offer.id, destination)).toBeNull()
  club.budget++
  club.wageBudget = 0
  expect(signAbroad(w, offer.id, destination)).toBeNull()
  expect(w).toEqual(before)
  expect(offer.fit.estimated).toBe(true)
})