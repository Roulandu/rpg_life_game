import { expect, it } from 'vitest'
import { ATTR_KEYS, computeLeagueTable } from '../../src/domain'
import { endSeason, foreignOffers, foreignStandings, playDay, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

function statistics(row: ReturnType<typeof foreignStandings>[number]) {
  const { clubId, played, won, drawn, lost, goalsFor, goalsAgainst, points, form } = row
  return { clubId, played, won, drawn, lost, goalsFor, goalsAgainst, points, form }
}

it('冬窗加盟后当地联赛积分、淘汰赛进度与签约前一致，历史赛程不补发奖金', () => {
  const w = readyWorld(42)
  const summer = foreignOffers(w)[0]
  while (w.week < 19) playDay(w, { autoResolve: true })
  const offer = foreignOffers(w)[0]
  expect(offer).toBeDefined()
  const previous = computeLeagueTable(w, w.clubs[w.clubId].leagueId)
  const code = offer.clubId.split(':')[1]
  const table = foreignStandings(w, code, 1)
  expect(table).toHaveLength(20)
  expect(table.every(r => r.played === 18)).toBe(true)
  const destination = createLeaguesAndClubs(w.seed + w.season, offer.clubId)
  const prior = structuredClone(w.international!.cup)
  const balance = w.finance.balance
  expect(signAbroad(w, summer.id, destination)).toBeNull()
  expect(signAbroad(w, offer.id, destination)).toBeTruthy()
  expect(w.international!.cup).toEqual(prior)
  expect(w.finance.balance).toBe(balance + offer.bonus - Math.round(offer.bonus * 0.05))
  expect(w.week).toBe(19)
  expect(Object.keys(w.clubs)).toHaveLength(40)
  expect(computeLeagueTable(w, w.clubs[w.clubId].leagueId)).toEqual(table.map(statistics))
  expect(foreignStandings(w, 'ENG', 2).map(statistics)).toEqual(previous)
  expect(foreignOffers(w)).toEqual([])
  const loaded = importWorld(exportWorld(w))
  while (loaded.week < 38) playDay(loaded, { autoResolve: true })
  const cup = Object.values(loaded.fixtures).filter(f => f.competitionId === 'cup:' + code)
  expect(cup).toHaveLength(39)
  expect(cup.every(f => f.decider?.winnerId)).toBe(true)
  expect(loaded.international?.cup?.games).toHaveLength(55)
}, 20000)

it('境外两级联赛按完整双循环升降级，切换国家不复用旧窗口报价', () => {
  const w = readyWorld()
  w.day = 4
  expect(foreignOffers(w).length).toBeGreaterThan(0)
  w.week = 5
  expect(foreignOffers(w)).toEqual([])
  w.week = 38
  w.day = 7
  const table = foreignStandings(w, 'ESP', 1)
  const relegated = table.at(-1)!.clubId
  endSeason(w)
  const next = foreignStandings(w, 'ESP', 2)
  expect(next.some(t => t.clubId === relegated)).toBe(true)
  expect(w.international?.pyramid?.ESP.champion).toBeTruthy()
  expect(importWorld(exportWorld(w)).international).toEqual(w.international)
})

it('能力尚未达到海外顶级联赛门槛时允许签约次级联赛', () => {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  for (const key of ATTR_KEYS) p.attributes[key] = 45
  p.potential = 55
  const offers = foreignOffers(w)
  expect(offers).toHaveLength(2)
  expect(offers.every(o => o.clubId.split(':')[2] === '2')).toBe(true)
  const offer = offers[0]
  expect(signAbroad(w, offer.id, createLeaguesAndClubs(w.seed + w.season, offer.clubId))).toBeTruthy()
  expect(w.leagues[w.clubs[w.clubId].leagueId].tier).toBe(2)
})
