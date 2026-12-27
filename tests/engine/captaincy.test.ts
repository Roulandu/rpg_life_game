import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { captainOrder, currentCaptain, type WorldState } from '../../src/domain'
import { careerAction, foreignOffers, signAbroad } from '../../src/engine'
import { settleArmband } from '../../src/engine/captaincy'
import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'
import { startWeek } from '../../src/engine/turn'
import { createLeaguesAndClubs } from '../../src/world'
import { PLAN, readyWorld } from '../fixtures/matchday'

function appoint(w: WorldState, apps: number) {
  for (const r of Object.values(w.relationships)) r.trust = 80
  w.office!.captaincy!.apps = apps
  return careerAction(w, { type: 'captain', id: 'apply' })
}

it('副队长可晋升，转会不继承职务和待办，累计带队履历保留', () => {
  const w = readyWorld(1)
  expect(careerAction(w, { type: 'captain', id: 'apply' })).toBeNull()
  expect(appoint(w, 6)).toContain('副队长')
  expect(captainOrder(w)[1]).toBe(w.playerId)
  expect(appoint(w, 12)).toContain('队长')
  expect(captainOrder(w)[0]).toBe(w.playerId)
  expect(appoint(w, 12)).toBeNull()
  const c = w.office!.captaincy!
  c.games = 2
  c.minutes = 154
  expect(careerAction(w, { type: 'captain', id: 'discipline' })).toBeTruthy()
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(importWorld(exportWorld(w)).office!.captaincy).toEqual({ apps: 0, games: 2, minutes: 154 })
})

it('在场队长可主动移交一次，恢复后按佩戴分钟结算，鼓舞队友只生效一次', () => {
  const input = readyWorld()
  appoint(input, 12)
  expect(careerAction(input, { type: 'captain', id: 'rally' })).toBeTruthy()
  expect(careerAction(input, { type: 'captain', id: 'discipline' })).toBeNull()
  const w = startWeek(input, PLAN).world
  const m = w.lastMatch!
  expect(currentCaptain(w, m)?.id).toBe(w.playerId)
  m.currentMinute = 5
  expect(careerAction(w, { type: 'handOver', id: 'foreign' })).toBeNull()
  const side = m.homeId === w.clubId ? 'home' : 'away'
  const other = m.lineups![side].find(p => p.id !== w.playerId)!
  const act = { type: 'handOver', id: other.id } as const
  expect(careerAction(w, act)).toBeTruthy()
  expect(careerAction(w, act)).toBeNull()
  const saved = importWorld(exportWorld(w))
  expect(currentCaptain(saved, saved.lastMatch!)!.id).toBe(other.id)
  m.bandPass!.id = w.playerId
  expect(() => importWorld(exportWorld(w))).toThrow()
  const mate = Object.values(saved.relationships).find(r => r.role === 'teammate')!
  const before = mate.tension
  autoResolveKeyMoments(saved)
  const final = finalizeMatchday(saved)!
  expect(final.armband?.slice(0, 2).map(p => p.minute)).toEqual([0, 5])
  expect(saved.office!.captaincy).toMatchObject({ apps: 13, games: 1, minutes: 5 })
  expect(saved.office!.captaincy!.duty).toBeUndefined()
  expect(mate.tension).toBeLessThan(before)
  const snapshot = structuredClone(saved.office!.captaincy)
  finalizeMatchday(saved)
  expect(importWorld(exportWorld(saved)).office!.captaincy).toEqual(snapshot)
})

it('副队长仅在正队长离场后接任，受伤退场再交给场上队员', () => {
  const w = readyWorld()
  appoint(w, 6)
  const [first, vice, third] = captainOrder(w)
  const match = startWeek(w, PLAN).world.lastMatch!
  const shifts = [[first, 0, 45], [vice, 20, 72], [third, 0, 90]] as const
  careerAction(w, { type: 'captain', id: 'discipline' })
  const mate = Object.values(w.relationships).find(r => r.role === 'teammate')!
  const before = mate.tension
  settleArmband(w, match, shifts.map(([id, from, to]) => ({ player: w.players[id], from, to })))
  expect(match.armband?.map(p => [p.minute, p.id])).toEqual([[0, first], [45, vice], [72, third]])
  expect(w.office!.captaincy!.minutes).toBe(27)
  expect(mate.tension).toBeGreaterThan(before)
})

it('未佩戴袖标时保留职责，终场交接记录不可乱序或晚于比赛', () => {
  const w = readyWorld()
  appoint(w, 6)
  careerAction(w, { type: 'captain', id: 'discipline' })
  const [first, vice] = captainOrder(w)
  const m = startWeek(w, PLAN).world.lastMatch!
  settleArmband(w, m, [first, vice].map(id => ({ player: w.players[id], from: 0, to: 90 })))
  expect(w.office!.captaincy).toMatchObject({ duty: 'discipline', games: 0, minutes: 0 })
  m.status = 'final'
  w.lastMatch = m
  expect(importWorld(exportWorld(w)).lastMatch?.armband).toEqual(m.armband)
  m.armband!.push({ minute: 0, id: vice, name: '副队长' })
  expect(() => importWorld(exportWorld(w))).toThrow()
  m.armband![1].minute = 91
  expect(() => importWorld(exportWorld(w))).toThrow()
})
