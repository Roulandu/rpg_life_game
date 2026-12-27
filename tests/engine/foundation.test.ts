import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { graduateStatus, type Project, type WorldState } from '../../src/domain'
import { careerAction, endSeason, foreignOffers, signAbroad } from '../../src/engine'
import { graduate } from '../../src/engine/foundation'
import { replenishSquads } from '../../src/engine/academy'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

function fund(w: WorldState, id: Project) {
  return careerAction(w, { type: 'fund', id })
}

it('真实支出只记一次，资金不足拒绝，捐助母队、教练、助学及伤病有实际效果', () => {
  const w = readyWorld(42)
  const club = w.clubs[w.clubId]
  const p = w.players[club.squadIds[0]]
  p.age = 16
  p.potential = 65
  p.injury = { kind: '测试伤情', daysLeft: 10, severity: 1 }
  w.finance.balance = 249999
  expect(fund(w, 'pitch')).toBeNull()
  expect(fund(w, 'school')).toBeNull()
  expect(fund(w, 'fake' as Project)).toBeNull()
  const start = w.finance.balance = 5000000
  const budget = club.budget
  const quality = club.coach.quality
  for (const id of ['home', 'coach', 'grant', 'care', 'pitch', 'school'] as const) {
    expect(fund(w, id)).toBeTruthy()
    expect(fund(w, id)).toBeNull()
  }
  const d = w.office!.foundation!
  expect(start - w.finance.balance).toBe(d.spent)
  expect(w.finance.ledger.slice(0, 6).reduce((s, e) => s - e.amount, 0)).toBe(d.spent)
  expect(club.budget).toBe(budget + 100000)
  expect(club.coach.quality).toBe(quality + 1)
  expect(p.potential).toBe(67)
  expect(p.injury?.daysLeft).toBe(7)
})

it('学校培养真实补员，保留注册号码与学籍，毕业后跨国能继续查人和帮助母队', () => {
  const w = readyWorld(42)
  w.finance.balance = 5000000
  fund(w, 'pitch')
  fund(w, 'school')
  const club = w.clubs[w.clubId]
  const count = club.squadIds.length
  w.players[club.squadIds[0]].age = 40
  w.week = 38
  const other = structuredClone(w)
  endSeason(w)
  endSeason(other)
  const d = w.office!.foundation!
  expect(d.graduates).toEqual(other.office!.foundation!.graduates)
  expect(d.graduates).toHaveLength(1)
  const g = d.graduates[0]
  expect(club.squadIds).toContain(g.id)
  expect(club.squadIds).toHaveLength(count)
  expect(w.office!.shirts!.byId[g.id]).toBeGreaterThan(0)
  expect(w.players[g.id].potential).toBe(g.potential)
  expect(graduateStatus(w, g)).toContain('在队')
  const bid = foreignOffers(w)[0]
  expect(signAbroad(w, bid.id, createLeaguesAndClubs(w.seed, bid.clubId))).toBeTruthy()
  const old = w.departed!.ENG.clubs[club.id]
  const before = old.budget
  expect(fund(w, 'home')).toBeTruthy()
  expect(old.budget).toBe(before + 100000)
  const copy = importWorld(exportWorld(w))
  expect(copy.office!.foundation).toEqual(d)
  expect(graduateStatus(copy, g)).toContain('离境')
})

it('没有退役空位时不虚增学员，同一届补员只培养一次', () => {
  const w = readyWorld(42)
  w.finance.balance = 900000
  fund(w, 'pitch')
  fund(w, 'school')
  graduate(w)
  expect(w.office!.foundation!.graduates).toHaveLength(0)
  const club = w.clubs[w.clubId]
  w.players[club.squadIds[0]].age = 40
  replenishSquads(w)
  const p = w.players[club.squadIds[0]]
  const potential = p.potential
  graduate(w)
  graduate(w)
  expect(w.office!.foundation!.graduates).toHaveLength(1)
  expect(p.potential).toBe(potential + 4)
})
