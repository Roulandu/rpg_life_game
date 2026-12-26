import { expect, it } from 'vitest'
import { careerAction, playDay } from '../../src/engine'
import { hireStaff, releaseStaff, staffCandidatesOf } from '../../src/engine/staffRoster'
import { readyWorld } from '../fixtures/matchday'

it('月报按结算月记录税费、支出和全部净额，不能把工资重复计入', () => {
  const w = readyWorld()
  const start = w.finance.balance
  for (let i = 0; i < 35; i++) playDay(w, { autoResolve: true })
  expect(w.finance.statements?.length).toBe(2)
  const rows = w.finance.statements!
  expect(rows.reduce((n, r) => n + r.income - r.expense, 0)).toBe(w.finance.balance - (w.finance.debt ?? 0) - start)
  expect(rows.every(r => r.tax > 0 && r.tax <= r.expense)).toBe(true)
})

it('公益与训练营共用本周档期，资金不足不扣体能', () => {
  const w = readyWorld()
  w.finance.balance = 100000
  const p = w.players[w.playerId]
  const fans = p.reputation.fanbase
  expect(careerAction(w, { type: 'charity' })).toBeTruthy()
  expect(p.reputation.fanbase).toBeGreaterThan(fans)
  expect(careerAction(w, { type: 'camp' })).toBeNull()
  w.week++
  w.finance.balance = 0
  const fitness = p.fitness
  expect(careerAction(w, { type: 'camp' })).toBeNull()
  expect(p.fitness).toBe(fitness)
  w.finance.balance = 100000
  const exp = p.exp
  expect(careerAction(w, { type: 'camp' })).toBeTruthy()
  expect(p.exp).toBeGreaterThan(exp)
})

it('新员工提前解约支付两周补偿，不足转欠款，周薪结算不重复', () => {
  const w = readyWorld()
  const candidate = staffCandidatesOf(w)[0]
  expect(hireStaff(w, candidate.id).ok).toBe(true)
  w.finance.balance = candidate.weeklyCost
  expect(releaseStaff(w, candidate.id)).toBe(true)
  expect(w.finance.debt).toBe(candidate.weeklyCost)
  expect(w.finance.balance).toBe(0)
  expect(releaseStaff(w, candidate.id)).toBe(false)
})

it('员工满八周成长，收到挖角报价后可支付留任奖金', () => {
  const w = readyWorld()
  const candidate = staffCandidatesOf(w).find(c => c.quality < 93)!
  hireStaff(w, candidate.id)
  for (let i = 0; i < 19 * 7; i++) playDay(w, { autoResolve: true })
  expect(w.staff[0].quality).toBeGreaterThan(candidate.quality)
  expect(w.staff[0].approached).toBe(true)
  expect(careerAction(w, { type: 'retain', id: candidate.id })).toBeTruthy()
  expect(careerAction(w, { type: 'retain', id: candidate.id })).toBeNull()
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  expect(w.staff[0].id).toBe(candidate.id)
})

it('多名员工符合条件时仅水平最高者收到邀请，未留任只离开一人', () => {
  const w = readyWorld()
  w.finance.balance = 10000000
  const pool = staffCandidatesOf(w)
  const first = pool[0]
  const second = pool.find(m => m.role !== first.role)!
  for (const m of [first, second]) expect(hireStaff(w, m.id).ok).toBe(true)
  w.staff[0].quality = 60
  w.staff[1].quality = 80
  for (const m of w.staff) m.serviceWeeks = 9
  w.week = 19
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  expect(w.staff.filter(m => m.approached).map(m => m.id)).toEqual([second.id])
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  expect(w.staff.map(m => m.id)).toEqual([first.id])
})
