import { it, expect } from 'vitest'
import { selectLineup } from '../../src/domain'
import { rotations } from '../../src/engine/rotations'
import { createRng } from '../../src/lib'
import { careerAction, hireStaff, playDay, releaseStaff, staffCandidatesOf } from '../../src/engine'
import { officeSeasonEnd } from '../../src/engine/office'
import { staffReview } from '../../src/engine/life'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'
import { member, staffed } from '../fixtures/staff'

it('请求九折有成交也有拒绝，读档不能重抽，拒绝后满十四日才可重聘', () => {
  const outcomes = new Set<string>()
  for (let seed = 1; seed <= 14 && outcomes.size < 2; seed++) {
    const w = readyWorld(seed)
    const candidate = staffCandidatesOf(w)[0]
    const action = { type: 'staffTalk', id: candidate.id } as const
    const snapshot = importWorld(exportWorld(w))
    const balance = w.finance.balance
    const message = careerAction(w, action)
    expect(message).toBeTruthy()
    expect(careerAction(snapshot, action)).toBe(message)
    expect(careerAction(w, action)).toBeNull()
    expect(w.finance.balance).toBe(balance)
    if (w.staff.length) {
      outcomes.add('签约')
      expect(w.staff[0].weeklyCost).toBe(Math.round(candidate.weeklyCost * 0.9))
      continue
    }
    outcomes.add('拒绝')
    const loaded = importWorld(exportWorld(w))
    expect(hireStaff(loaded, candidate.id).reason).toBe('cooldown')
    for (let day = 0; day < 13; day++) playDay(loaded, { autoResolve: true })
    expect(hireStaff(loaded, candidate.id).reason).toBe('cooldown')
    playDay(loaded, { autoResolve: true })
    expect(hireStaff(loaded, candidate.id).ok).toBe(true)
  }
  expect(outcomes.size).toBe(2)
})

it('服务期满转按周雇用，续聘支付一次奖金，换季只影响没有保底的成员', () => {
  const w = readyWorld(42)
  w.finance.balance = 1000000
  const c = staffCandidatesOf(w).find(item => item.quality < 85)!
  hireStaff(w, c.id)
  expect(w.news[0].title).toContain(c.nameZh)
  for (let i = 0; i < 12; i++) {
    w.week = i + 1
    staffReview(w)
  }
  const m = w.staff[0]
  expect(m.contractWeeks).toBe(0)
  expect(w.news.some(n => n.title.includes('按周雇用'))).toBe(true)
  const rolling = structuredClone(w)
  officeSeasonEnd(rolling)
  expect(rolling.staff[0].quality).toBe(m.quality - 2)
  const action = { type: 'renewStaff', id: c.id } as const
  expect(careerAction(w, action)).toContain('续聘')
  expect(careerAction(w, action)).toBeNull()
  expect(w.finance.balance).toBe(1000000 - c.weeklyCost)
  expect(m.contractWeeks).toBe(12)
  officeSeasonEnd(w)
  expect(m.quality).toBe(c.quality + 1)
  releaseStaff(w, c.id)
  expect(w.news[0].title).toContain('解约')
  expect(w.finance.statements![0].details!.staffContract).toBe(3 * c.weeklyCost)
})

it.each(['doctor', 'psychologist', 'trainer'] as const)('%s 合作满八周可使用一次对应服务，换档不能重领', role => {
  const w = staffed([member(role, 75)])
  const m = w.staff[0]
  const p = w.players[w.playerId]
  p.fitness = p.morale = 60
  const exp = p.exp
  m.serviceWeeks = 7
  const session = { type: 'staffSession', id: m.id } as const
  expect(careerAction(w, session)).toBeNull()
  staffReview(w)
  expect(careerAction(w, session)).toContain(m.nameZh)
  if (role === 'doctor') expect(p.fitness).toBe(66)
  if (role === 'psychologist') expect(p.morale).toBe(65)
  if (role === 'trainer') expect(p.exp).toBeGreaterThan(exp)
  expect(careerAction(importWorld(exportWorld(w)), session)).toBeNull()
  m.serviceWeeks = 16
  expect(careerAction(w, session)).toBeTruthy()
})
function compare(wage: number) {
  const w = readyWorld(42)
  const club = Object.values(w.clubs).find(c => c.id !== w.clubId)!
  const squad = club.squadIds.map(id => w.players[id])
  for (const p of squad) p.contract.wageWeekly = wage
  const lineup = selectLineup(club, w.players)
  let count = 0
  let days = 0
  for (let seed = 0; seed < 500; seed++) {
    w.seed = seed
    rotations(w, club, lineup, createRng(seed))
    for (const p of squad) {
      if (p.injury) {
        count++
        days += p.injury.daysLeft
        p.injury = null
      }
    }
  }
  return { count, days }
}

it('相同五百场轮换中，综合保障降低实际伤退次数与休战总天数', () => {
  const basic = compare(50000)
  const full = compare(500000)
  expect(full.count).toBeLessThan(basic.count)
  expect(full.days).toBeLessThan(basic.days)
  expect(full.count).toBeGreaterThan(0)
})
