import { expect, it } from 'vitest'
import { computeLeagueTable } from '../../src/domain'
import { playDay } from '../../src/engine'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('四十队单败淘汰，三十九场决出唯一冠军，联赛积分不受影响', () => {
  const world = readyWorld(42)
  while (world.week < 37) playDay(world, { autoResolve: true })
  const cup = Object.values(world.fixtures).filter(f => f.competitionId === 'cup:ENG')
  expect(cup).toHaveLength(39)
  expect(cup.every(f => f.status === 'played' && f.decider?.winnerId)).toBe(true)
  const losers = cup.map(f => f.homeId === f.decider!.winnerId ? f.awayId : f.homeId)
  expect(new Set(losers).size).toBe(39)
  expect(cup.filter(f => f.round === 6)).toHaveLength(1)
  expect(cup.some(f => f.decider?.penalties)).toBe(true)
  expect(cup.every(f => f.day === 3 && f.week % 5 !== 0)).toBe(true)
  const league = world.clubs[world.clubId].leagueId
  expect(computeLeagueTable(world, league).every(row => row.played === 36)).toBe(true)
  expect(importWorld(exportWorld(world))).toEqual(world)
}, 20000)

it('回归: 周三和周末两场可分别暂停，重载不重复结算', () => {
  let w = readyWorld(42)
  playDay(w, { autoResolve: true })
  const cup = Object.values(w.fixtures).find(f => f.competitionId === 'cup:ENG')!
  expect(cup).toBeDefined()
  const id = cup.homeId
  const previous = w.clubId
  for (const f of Object.values(w.fixtures).filter(f => f.competitionId === 'cup:ENG')) {
    if (f.homeId === previous) f.homeId = id
    if (f.awayId === previous) f.awayId = id
  }
  cup.homeId = previous
  w.week = cup.week
  w.day = 3
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  w = importWorld(exportWorld(w))
  playDay(w, { autoResolve: true })
  expect(w.day).toBe(4)
  expect(w.fixtures[cup.id].decider?.winnerId).toBeTruthy()
  while (w.day < 6) playDay(w, { autoResolve: false })
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(w.lastMatch?.fixtureId).not.toBe(cup.id)
  expect(w.finance.ledger.filter(line => line.type === 'wage')).toHaveLength(0)
})
