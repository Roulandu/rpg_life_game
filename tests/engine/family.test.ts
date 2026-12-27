import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, foreignOffers, signAbroad } from '../../src/engine'
import { officeSunday } from '../../src/engine/office'
import { applyDailyAction } from '../../src/engine/training'
import { createLeaguesAndClubs } from '../../src/world'
import type { FamilyChoice, WorldState } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

function choose(w: WorldState, id: FamilyChoice) {
  return careerAction(w, { type: 'familyLife', id })
}

function adult() {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  p.age = 21
  p.birthYear = w.season - p.age
  return w
}

function advance(w: WorldState, weeks: number) {
  for (let i = 0; i < weeks; i++) {
    officeSunday(w)
    w.week++
  }
}

it('未成年不能开启或约会，周计划计陪伴，非法操作与重复点击不改变记录', () => {
  const w = readyWorld()
  w.players[w.playerId].age = 17
  for (const id of ['enable', 'meet', 'date', 'marry', 'child', 'bad'] as FamilyChoice[]) {
    expect(choose(w, id)).toBeNull()
  }
  applyDailyAction(w, 'family')
  expect(w.office!.family!.visits).toBe(1)
  expect(choose(w, 'visit')).toBeNull()
  w.week++
  const family = Object.values(w.relationships).find(r => r.role === 'family')!
  const trust = family.trust
  expect(choose(w, 'visit')).toBeTruthy()
  expect(family.trust).toBeGreaterThan(trust)
  expect(choose(w, 'visit')).toBeNull()
})

it('同龄恋爱、关闭冻结、相处、结婚、子女和读档形成独立记录', () => {
  const w = adult()
  expect(choose(w, 'meet')).toBeNull()
  expect(choose(w, 'enable')).toBeTruthy()
  expect(choose(w, 'meet')).toBeTruthy()
  const d = w.office!.family!
  expect(choose(w, 'marry')).toBeNull()
  expect(choose(w, 'disable')).toBeTruthy()
  const snapshot = structuredClone(d.partner)
  advance(w, 4)
  expect(choose(w, 'date')).toBeNull()
  expect(d.partner).toEqual(snapshot)
  expect(choose(w, 'enable')).toBeTruthy()
  for (let i = 0; i < 4; i++) {
    expect(choose(w, 'date')).toBeTruthy()
    expect(choose(w, 'date')).toBeNull()
    advance(w, 1)
  }
  expect(choose(w, 'marry')).toBeTruthy()
  expect(choose(w, 'child')).toBeNull()
  advance(w, 12)
  expect(choose(w, 'child')).toBeTruthy()
  expect(choose(w, 'child')).toBeNull()
  expect(d.children).toHaveLength(1)
  expect(d.children[0].id).not.toBe(d.partner!.id)
  expect(choose(w, 'disable')).toBeTruthy()
  expect(importWorld(exportWorld(w)).office!.family).toEqual(d)
})

it('跨国后可两地生活再团聚，搬家检查现金、只扣一次，往返保留决定', () => {
  const w = adult()
  const bid = foreignOffers(w)[0]
  expect(signAbroad(w, bid.id, createLeaguesAndClubs(w.seed, bid.clubId))).toBeTruthy()
  const d = w.office!.family!
  expect(d.home).toBe('ENG')
  expect(choose(w, 'apart')).toBeTruthy()
  const person = Object.values(w.relationships).find(r => r.role === 'family')!
  const trust = person.trust
  advance(w, 4)
  expect(person.trust).toBeLessThan(trust)
  w.finance.balance = 49999
  expect(choose(w, 'move')).toBeNull()
  w.finance.balance = 60000
  expect(choose(w, 'move')).toBeTruthy()
  expect(choose(w, 'move')).toBeNull()
  expect(w.finance.balance).toBe(10000)
  expect(w.finance.ledger.filter(e => e.label === '家庭搬迁')).toHaveLength(1)
  expect(importWorld(exportWorld(w)).office!.family!.home).toBe(w.clubs[w.clubId].countryCode)
})

it('跨国租借回归后解除异地，退役家庭选择只能结算一次', () => {
  const w = adult()
  const bid = foreignOffers(w)[0]
  expect(signAbroad(w, bid.loanId, createLeaguesAndClubs(w.seed, bid.clubId))).toBeTruthy()
  expect(choose(w, 'apart')).toBeTruthy()
  expect(careerAction(w, { type: 'recall' })).toBeTruthy()
  expect(choose(w, 'move')).toBeNull()
  w.retired = true
  expect(choose(w, 'home')).toBeTruthy()
  expect(choose(w, 'community')).toBeNull()
  expect(choose(w, 'enable')).toBeNull()
  expect(importWorld(exportWorld(w)).office!.family!.retirement).toBe('home')
})

it('生活页先陪伴后不再重复发周计划收益，退役后仍可关闭感情线', () => {
  const w = adult()
  expect(choose(w, 'visit')).toBeTruthy()
  const person = Object.values(w.relationships).find(r => r.role === 'family')!
  const trust = person.trust
  applyDailyAction(w, 'family')
  expect(person.trust).toBe(trust)
  expect(w.office!.family!.visits).toBe(1)
  expect(choose(w, 'enable')).toBeTruthy()
  w.retired = true
  expect(choose(w, 'disable')).toBeTruthy()
  expect(w.office!.family!.romance).toBe(false)
})

it('家人记忆随孩子成长，每周相聚不重复同一句', () => {
  const w = adult()
  const d = w.office!.family!
  d.children.push({ id: 'child:' + w.playerId + ':0', name: '小星', birth: w.season - 18, joined: 12 })
  for (let i = 0; i < 3; i++) {
    choose(w, 'visit')
    w.week++
  }
  expect(new Set(d.memories.map(m => m.text)).size).toBe(3)
  expect(d.memories[0].text).toContain('小星')
})
