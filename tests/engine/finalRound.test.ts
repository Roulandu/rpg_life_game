import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { computeLeagueTable, leagueRules, promotionPlaces } from '../../src/domain'
import { liveStandings } from '../../src/engine'
import { simulateDayFixtures } from '../../src/engine/match'
import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'
import { leagueTopScorer } from '../../src/engine/seasonAwards'
import { lastRound } from '../fixtures/finalRound'

it('只展示末轮同日同联赛，零分钟无未来进球，重载和查询不提前结算', () => {
  const { w, fixture, report } = lastRound()
  report.currentMinute = 0
  const before = structuredClone(w)
  const board = liveStandings(w)!
  expect(board.games).toHaveLength(9)
  expect(board.games.every(g => !g.homeGoals && !g.awayGoals)).toBe(true)
  expect(board.events).toEqual([])
  expect(board.scorers).toEqual([])
  expect(w).toEqual(before)
  report.currentMinute = 45
  const half = liveStandings(w)!
  expect(half.events.length).toBeGreaterThan(0)
  expect(half.events.every(g => g.minute <= 45)).toBe(true)
  expect(half.events.length).toBe(half.games.reduce((n, g) => n + g.homeGoals + g.awayGoals, 0))
  expect(liveStandings(importWorld(exportWorld(w)))).toEqual(half)
  const other = w.fixtures[half.games[0].id]
  other.day = 3
  expect(liveStandings(w)!.games).toHaveLength(8)
  fixture.round--
  expect(liveStandings(w)).toBeNull()
  fixture.competitionId = 'cup:ENG'
  expect(liveStandings(w)).toBeNull()
})

it.each([1, 2])('第 %i 级联赛的临场分界与名额一致', tier => {
  const { w, league } = lastRound(tier)
  const zones = liveStandings(w)!.table.map(row => row.zone)
  if (tier === 1) {
    expect(zones[0]).toBe('争冠领跑')
    expect(zones.filter(z => z === '洲际资格')).toHaveLength(leagueRules('ENG').continental - 1)
    expect(zones.filter(z => z === '降级区')).toHaveLength(league.relegationSlots)
    expect(zones.at(-league.relegationSlots - 1)).toBe('保级线')
  } else {
    const { direct, contenders } = promotionPlaces(w, league)
    expect(zones.filter(z => z === '直接升级')).toHaveLength(direct)
    expect(zones.filter(z => z === '升级附加赛')).toHaveLength(contenders)
  }
})

it.each([1, 42, 2026])('种子 %i 末轮终场前后逐队对账，射手和助攻与正式统计完全相同', seed => {
  const { w, league, report } = lastRound(2, seed)
  autoResolveKeyMoments(w)
  report.currentMinute = 90
  const before = structuredClone(w)
  const board = liveStandings(w)!
  expect(w).toEqual(before)
  finalizeMatchday(w)
  simulateDayFixtures(w)
  expect(liveStandings(w)).toBeNull()
  expect(board.table.map(r => r.clubId)).toEqual(computeLeagueTable(w, league.id).map(r => r.clubId))
  for (const row of board.table) expect(row).toMatchObject(computeLeagueTable(w, league.id).find(r => r.clubId === row.clubId)!)
  for (const game of board.games) expect(w.fixtures[game.id]).toMatchObject(game)
  expect(board.scorers[0].id).toBe(leagueTopScorer(w, league.id)?.id)
  for (const row of board.scorers) {
    expect(w.players[row.id].seasonStats).toMatchObject({ goals: row.goals, assists: row.assists })
  }
  const total = board.scorers.reduce((sum, p) => sum + p.goals, 0)
  expect(total).toBe(board.events.length + report.goals.length)
})
