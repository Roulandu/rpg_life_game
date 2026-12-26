import { expect, it } from 'vitest'
import { careerAction, careerOffers, endSeason, playDay } from '../../src/engine'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

function expiring() {
  const w = readyWorld(42)
  w.week = w.totalWeeks - 3
  w.players[w.playerId].contract.endSeason = w.season
  return w
}

it('免签可议价，读档后留在老东家到季末再按原条件报到', () => {
  const w = expiring()
  const old = w.clubId
  const first = careerOffers(w)[0]
  expect(first).toMatchObject({ fee: 0, loan: false })
  expect(careerAction(w, { type: 'negotiate', id: first.id })).toBeTruthy()
  const offer = careerOffers(w)[0]
  expect(offer.wage).toBeGreaterThan(first.wage)
  const budget = w.clubs[offer.clubId].budget
  const cash = w.finance.balance
  expect(careerAction(w, { type: 'accept', id: first.id })).toContain('预签')
  expect(w.clubId).toBe(old)
  expect(w.finance.balance).toBe(cash)
  expect(careerAction(w, { type: 'renew' })).toBeNull()
  expect(careerAction(w, { type: 'accept', id: first.id })).toBeNull()
  const saved = importWorld(exportWorld(w))
  endSeason(saved)
  const p = saved.players[saved.playerId]
  expect(p.history.at(-1)?.clubId).toBe(old)
  expect(p.clubId).toBe(offer.clubId)
  const opener = saved.news.find(n => n.id === 'news:season:start:' + saved.season)
  expect(opener?.body).toContain(saved.clubs[offer.clubId].nameZh)
  expect(p.contract).toMatchObject({ startSeason: saved.season, wageWeekly: offer.wage })
  expect(saved.clubs[offer.clubId].budget).toBe(budget)
  expect(saved.finance.ledger.filter(e => e.type === 'transfer')).toHaveLength(1)
  expect(careerOffers(saved)).toHaveLength(0)
  expect(importWorld(exportWorld(saved))).toEqual(saved)
})

it('续约后旧免签报价失效，合同临近截止会停止快进', () => {
  const w = expiring()
  const first = careerOffers(w)[0]
  expect(first).toBeDefined()
  w.week = w.totalWeeks
  w.day = 6
  expect(playDay(w, { autoResolve: true }).stopReason).toBeTruthy()
  expect(careerAction(w, { type: 'renew' })).toBeTruthy()
  expect(careerAction(w, { type: 'accept', id: first.id })).toBeNull()
})

it('季间自由球员市场保持每队位置结构，且没有双重注册', () => {
  const w = readyWorld(42)
  endSeason(w)
  const shape = () => Object.values(w.clubs).map(c => c.squadIds.map(id => w.players[id].position).sort())
  const before = shape()
  const original = structuredClone(w)
  endSeason(w)
  const changes = Object.values(w.players).filter(p => original.players[p.id] && original.players[p.id].clubId !== p.clubId)
  expect(changes.length).toBeGreaterThan(0)
  expect(shape()).toEqual(before)
  for (const p of changes) {
    expect(original.players[p.id].contract.endSeason).toBeLessThan(w.season)
    expect(p.contract.clubId).toBe(p.clubId)
    expect(p.history.at(-1)?.clubId).toBe(original.players[p.id].clubId)
    expect(w.clubs[p.clubId].squadIds).toContain(p.id)
  }
  const ids = Object.values(w.clubs).flatMap(c => c.squadIds)
  expect(new Set(ids).size).toBe(ids.length)
  expect(importWorld(exportWorld(w))).toEqual(w)
})

it('预签目的地无效则整档拒绝，退役优先于预签、不发签字费', () => {
  const w = expiring()
  const old = w.clubId
  w.players[w.playerId].age = 37
  careerAction(w, { type: 'accept', id: careerOffers(w)[0].id })
  const bad = structuredClone(w)
  bad.office!.precontract!.clubId = old
  expect(() => importWorld(exportWorld(bad))).toThrow()
  endSeason(w)
  expect(w.retired).toBe(true)
  expect(w.clubId).toBe(old)
  expect(w.office?.precontract).toBeUndefined()
  expect(w.finance.ledger.some(e => e.type === 'transfer')).toBe(false)
})
