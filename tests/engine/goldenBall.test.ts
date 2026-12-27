import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { museumItems } from '../../src/domain'
import { endSeason, foreignOffers, playDay, signAbroad } from '../../src/engine'
import { foreignNominees } from '../../src/engine/foreignNominees'
import { foreignStandings } from '../../src/engine'
import { awardGoldenBall } from '../../src/engine/goldenBall'
import { createLeaguesAndClubs } from '../../src/world'
import { starSeason } from '../fixtures/saveV50'

it('跨联赛金球奖先评后清空统计，冠军获得荣誉，世界候选跨国仍可追溯', () => {
  const w = starSeason()
  const copy = structuredClone(w)
  const transition = endSeason(w)
  endSeason(copy)
  const entry = w.office!.goldenBalls![0]
  expect(copy.office!.goldenBalls).toEqual([entry])
  expect(entry.ranking).toHaveLength(10)
  expect(entry.ranking[0].id).toBe(w.playerId)
  expect(entry.ranking[0].goals).toBe(42)
  expect(new Set(entry.ranking.map(n => n.country)).size).toBeGreaterThan(1)
  expect(transition.awards).toContain('金球奖')
  expect(museumItems(w).filter(i => i.title === '金球奖')).toHaveLength(1)
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(importWorld(exportWorld(w)).office!.goldenBalls).toEqual([entry])
})

it('未到赛季末不评选，低于十二次出场不参选，重复结算不重复发奖', () => {
  const w = starSeason()
  const u = w.players[w.playerId]
  u.seasonStats.appearances = 11
  w.week = 5
  awardGoldenBall(w)
  expect(w.office!.goldenBalls).toEqual([])
  w.week = w.totalWeeks
  awardGoldenBall(w)
  awardGoldenBall(w)
  expect(w.office!.goldenBalls).toHaveLength(1)
  expect(w.office!.goldenBalls![0].ranking.some(n => n.id === u.id)).toBe(false)
})

it('逐日跨过末周后在真实赛季切换时评奖，第二季保留上一届', () => {
  const w = starSeason()
  const first = playDay(w, { autoResolve: true })
  expect(first.seasonTransition).toBeTruthy()
  expect(w.office!.goldenBalls![0]?.season).toBe(w.season - 1)
  w.week = w.totalWeeks
  w.day = 7
  playDay(w, { autoResolve: true })
  expect(w.office!.goldenBalls!.map(y => y.season)).toEqual([2027, 2026])
})

it('背景冠军队按真实总进球分配，贡献与出场机会相关，常用主力比轮换进球更多', () => {
  const w = starSeason()
  w.week++
  const forwards = ['ESP', 'FRA', 'GER', 'ITA', 'POR'].flatMap(code => {
    const team = foreignStandings(w, code, 1)[0]
    const players = foreignNominees(w, code)
    expect(players.every(p => p.club === team.clubId && p.background)).toBe(true)
    expect(players.reduce((total, p) => total + p.goals, 0)).toEqual(team.goalsFor)
    return players.filter(p => p.position === 'ST' || p.position === 'RW' || p.position === 'LW')
  })
  const regulars = forwards.filter(p => p.apps >= 33)
  const subs = forwards.filter(p => p.apps < 26)
  const mean = (pool: typeof forwards) => pool.reduce((n, p) => n + p.goals, 0) / pool.length
  expect(mean(regulars)).toBeGreaterThan(mean(subs) * 3)
})
