import { expect, it } from 'vitest'
import { COUNTRY_PACKS, generateWorld } from '../../src/world'
import { computeLeagueTable, type WorldState } from '../../src/domain'
import { playDay } from '../../src/engine'
import { divisions } from '../../src/engine/foreignStandings'
import { promotionResult } from '../../src/engine/promotion'
import { continentalDay } from '../../src/engine/continental'
import { endSeason } from '../../src/engine/season'
import { exportWorld, importWorld } from '../../src/db'
import { testOptions, TEST_NOW } from '../fixtures/career'

function career(code: string) {
  return generateWorld(testOptions({ clubId: 'club:' + code + ':2:01' }), TEST_NOW)
}

function expectDraw(w: WorldState, ids: string[]) {
  continentalDay(w)
  const teams = w.international!.cup!.teams.map(t => t.id)
  expect(new Set(teams).size).toBe(16)
  expect(teams.filter(id => w.clubs[id]).sort()).toEqual([...ids].sort())
}

it('15 国前后台名额一致，分国结算直接升级、附加赛与洲际入围', () => {
  expect(COUNTRY_PACKS).toHaveLength(15)
  for (const { code } of COUNTRY_PACKS) {
    const w = career(code)
    const background = divisions(w, code).leagues
    const slots = ['CHN', 'KOR', 'NGA'].includes(code) ? 2 : 3
    const direct = ['BRA', 'ARG', 'MEX', 'NGA'].includes(code)
    const seats = ['ENG', 'ESP', 'GER', 'ITA', 'FRA'].includes(code) ? 4 : slots
    const id = 'league:' + code + ':'
    for (const leagues of [w.leagues, background]) {
      expect(leagues[id + 1].relegationSlots, code).toBe(slots)
      expect(leagues[id + 2].promotionSlots, code).toBe(slots)
    }
    const movement = promotionResult(w)!
    const ranking = computeLeagueTable(w, id + 2).map(r => r.clubId)
    expect(movement.promoted).toHaveLength(slots)
    expect(movement.promoted.slice(0, slots - 1)).toEqual(ranking.slice(0, slots - 1))
    expect(w.international!.playoffs?.length ?? 0, code).toBe(direct ? 0 : 3)
    if (direct) expect(movement.promoted).toEqual(ranking.slice(0, slots))
    const ids = computeLeagueTable(w, id + 1).slice(0, seats).map(r => r.clubId)
    expect(w.international!.qualified, code).toEqual(ids)
    expectDraw(w, ids)
  }
}, 20000)

it('杯赛冠军可从次级晋级洲际杯，重复资格不挤掉联赛席位', () => {
  const w = career('ENG')
  const id = 'cup:ENG:' + w.season + ':6:0'
  const ids = computeLeagueTable(w, 'league:ENG:1').slice(0, 4).map(r => r.clubId)
  const sample = Object.values(w.fixtures)[0]
  for (const winnerId of [ids[0], w.clubId]) {
    w.fixtures[id] = { ...sample, id, competitionId: 'cup:ENG', round: 6, decider: { winnerId } }
    promotionResult(w)
    expect(w.international!.qualified).toEqual([...new Set([...ids, winnerId])])
  }
  expectDraw(w, [...ids, w.clubId])
})

it('旧档本季名额不被重写，跨季采用新规则并只发一次冠军与升级奖金', () => {
  const w = career('CHN')
  w.leagues['league:CHN:1'].relegationSlots = 3
  w.leagues['league:CHN:2'].promotionSlots = 3
  expect(promotionResult(w)!.promoted).toHaveLength(3)
  const result = endSeason(w)
  expect(result.promoted && result.champion).toBe(true)
  expect(w.leagues['league:CHN:1'].relegationSlots).toBe(2)
  expect(w.leagues['league:CHN:2'].promotionSlots).toBe(2)
  expect(w.news.filter(n => n.title === '升级成功')).toHaveLength(1)
  expect(w.finance.ledger.filter(e => e.label === '升级奖金').map(e => e.amount)).toEqual([1000000])
  expect(w.finance.ledger.filter(e => e.label === '联赛冠军奖金').map(e => e.amount)).toEqual([2000000])
  expect(importWorld(exportWorld(w)).leagues).toEqual(w.leagues)
})

function checkDivisions(w: WorldState) {
  for (const league of Object.values(w.leagues)) {
    expect(league.clubIds).toHaveLength(20)
    for (const id of league.clubIds) {
      expect(w.clubs[id].leagueId).toBe(league.id)
      expect(w.clubs[id].tier).toBe(league.tier)
    }
    const fixtures = Object.values(w.fixtures).filter(f => f.competitionId === league.id)
    expect(fixtures).toHaveLength(380)
    expect(new Set(fixtures.map(f => f.homeId + '/' + f.awayId)).size).toBe(380)
    expect(fixtures.every(f => league.clubIds.includes(f.homeId) && league.clubIds.includes(f.awayId))).toBe(true)
  }
  expect(Object.keys(w.international!.pyramid!)).toHaveLength(15)
  for (const p of Object.values(w.international!.pyramid!)) {
    expect(new Set([...p.top, ...p.lower]).size).toBe(40)
    expect(p.top).toContain(p.champion)
  }
}

it('连续五赛季重建联赛赛程，15 国无重复或遗失球队', () => {
  const w = career('KOR')
  for (let season = 0; season < 5; season++) {
    const start = w.season
    const top = [...w.leagues['league:KOR:1'].clubIds]
    for (let i = 0; i < 270 && start === w.season; i++) playDay(w, { autoResolve: true })
    expect(w.season).toBe(start + 1)
    expect(w.leagues['league:KOR:1'].clubIds.filter(id => !top.includes(id))).toHaveLength(2)
    checkDivisions(w)
  }
}, 60000)