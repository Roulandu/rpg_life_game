import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { computeClubStrength } from '../../src/domain'
import type { WorldState } from '../../src/domain'
import { endSeason, playDay } from '../../src/engine'
import { officeSunday } from '../../src/engine/office'
import { readyWorld } from '../fixtures/matchday'

function deadline(week: number) {
  const w = readyWorld(42)
  w.week = week
  w.day = 7
  return w
}

function clubs(w: WorldState) {
  return Object.values(w.clubs)
}

function shape(w: WorldState) {
  return clubs(w).map(c => c.squadIds.map(id => w.players[id].position).sort())
}

function total(w: WorldState) {
  return clubs(w).reduce((sum, c) => sum + c.budget, 0)
}

it.each([4, 22])('第 %i 周关闭窗口时现金补差，阵容合同同步且存档可复现', week => {
  const w = deadline(week)
  const before = structuredClone(w)
  playDay(w, { autoResolve: true })
  const moves = Object.values(w.players).filter(p => before.players[p.id].clubId !== p.clubId)
  expect(moves.length).toBeGreaterThan(0)
  expect(w.office?.market?.[0]).toContain('永久转会')
  expect(w.office?.market?.[0]).toContain('补差 £')
  expect(shape(w)).toEqual(shape(before))
  expect(total(w)).toBe(total(before))
  expect(clubs(w).some(c => c.budget < before.clubs[c.id].budget)).toBe(true)
  expect(clubs(w).every(c => c.budget >= 0)).toBe(true)
  expect(w.clubs[w.clubId].squadIds).toEqual(before.clubs[w.clubId].squadIds)
  const ids = clubs(w).flatMap(c => c.squadIds)
  expect(new Set(ids).size).toBe(ids.length)
  for (const p of moves) {
    const club = w.clubs[p.clubId]
    expect(club.squadIds).toContain(p.id)
    expect(p.contract).toMatchObject({ clubId: club.id, startSeason: w.season, endSeason: w.season + 2 })
    expect(p.contract.wageWeekly * w.totalWeeks).toBeLessThanOrEqual(club.wageBudget)
    expect(p.seasonStats.clubId).toBe(club.id)
    expect(p.history.at(-1)?.clubId).toBe(before.players[p.id].clubId)
    expect(club.strength).toEqual(computeClubStrength(club, w.players))
  }
  const replay = importWorld(exportWorld(before))
  playDay(replay, { autoResolve: true })
  expect(importWorld(exportWorld(w))).toEqual(replay)
})

it('结算无重复，交易动态上限四十条，球员个人账本不受影响', () => {
  const w = deadline(4)
  w.office!.market = Array(40).fill('免签')
  const finance = structuredClone(w.finance)
  officeSunday(w)
  expect(w.office!.market![0]).toContain('永久转会')
  const after = structuredClone(w)
  officeSunday(w)
  expect(w.office!.market).toHaveLength(40)
  expect(w.finance).toEqual(finance)
  expect(w.clubs).toEqual(after.clubs)
  expect(w.players).toEqual(after.players)
})

it.each(['窗外', '转会费不足', '工资超限'])('%s 时没有永久交易', reason => {
  const w = deadline(reason === '窗外' ? 7 : 4)
  for (const c of clubs(w)) {
    if (reason === '转会费不足') c.budget = 0
    if (reason === '工资超限') c.wageBudget = 0
  }
  const before = structuredClone(w)
  officeSunday(w)
  expect(w.clubs).toEqual(before.clubs)
  expect(w.office!.market).toEqual([])
})

it('免签同样遵守工资上限，零上限时原队续约且不收转会费', () => {
  const w = readyWorld(42)
  for (const p of Object.values(w.players)) p.contract.endSeason = w.season
  for (const c of clubs(w)) c.wageBudget = 0
  const before = structuredClone(w)
  endSeason(w)
  expect(w.office!.market?.length).toBe(0)
  expect(total(w)).toBe(total(before))
  expect(Object.values(w.players).every(p => p.contract.endSeason >= w.season)).toBe(true)
})