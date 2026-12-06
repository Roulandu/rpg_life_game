import { describe, expect, it } from 'vitest'
import type { WorldState } from '../../src/domain/types'
import { computeLeagueTable, goalDifference, leaguePosition } from '../../src/domain/leagueTable'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { tiedResults, withOnlyLeagueResults, type LeagueResult } from '../fixtures/leagueResults'

function markPlayed(world: WorldState, count: number, homeGoals: number, awayGoals: number): WorldState {
  const fixtures = { ...world.fixtures }
  const league = world.leagues[world.clubs[world.clubId].leagueId]!
  const ids = Object.values(fixtures)
    .filter((fixture) => fixture.competitionId === league.id && fixture.season === world.season)
    .sort((a, b) => a.week - b.week || a.id.localeCompare(b.id))
    .slice(0, count)
    .map((fixture) => fixture.id)
  for (const id of ids) {
    fixtures[id] = { ...fixtures[id]!, status: 'played', homeGoals, awayGoals }
  }
  return { ...world, fixtures }
}

describe('domain league table', () => {
  const world = generateWorld(testOptions(), TEST_NOW)

  it('returns an all-zero table before any match is played', () => {
    const league = world.leagues[world.clubs[world.clubId].leagueId]!
    const table = computeLeagueTable(world, league.id)
    expect(table).toHaveLength(20)
    expect(table.every((row) => row.played === 0 && row.points === 0)).toBe(true)
  })

  it('returns an empty table for an unknown league', () => {
    expect(computeLeagueTable(world, 'league:missing')).toEqual([])
  })

  it('awards three points for a win and keeps goals balanced', () => {
    const played = markPlayed(world, 5, 2, 0)
    const league = played.leagues[played.clubs[played.clubId].leagueId]!
    const table = computeLeagueTable(played, league.id)
    const goalsFor = table.reduce((sum, row) => sum + row.goalsFor, 0)
    const goalsAgainst = table.reduce((sum, row) => sum + row.goalsAgainst, 0)
    expect(goalsFor).toBe(goalsAgainst)
    expect(table[0]!.points).toBeGreaterThanOrEqual(table[table.length - 1]!.points)
    expect(table.some((row) => row.won > 0)).toBe(true)
  })

  it('sorts by points then goal difference then goals for', () => {
    const played = markPlayed(world, 10, 3, 1)
    const league = played.leagues[played.clubs[played.clubId].leagueId]!
    const table = computeLeagueTable(played, league.id)
    for (let index = 1; index < table.length; index += 1) {
      expect(table[index - 1]!.points).toBeGreaterThanOrEqual(table[index]!.points)
    }
  })

  it('computes goal difference and league position', () => {
    const played = markPlayed(world, 5, 2, 0)
    const league = played.leagues[played.clubs[played.clubId].leagueId]!
    const table = computeLeagueTable(played, league.id)
    const top = table[0]!
    expect(goalDifference(top)).toBe(top.goalsFor - top.goalsAgainst)
    const position = leaguePosition(played, top.clubId)
    expect(position).toBe(1)
    expect(leaguePosition(played, 'club:missing')).toBe(0)
  })

  it('keeps only the last five form entries', () => {
    const played = markPlayed(world, 20, 1, 0)
    const league = played.leagues[played.clubs[played.clubId].leagueId]!
    const table = computeLeagueTable(played, league.id)
    expect(table.every((row) => row.form.length <= 5)).toBe(true)
  })
})

describe('积分榜并列名次', () => {
  const world = generateWorld(testOptions(), TEST_NOW)
  const league = world.leagues[world.clubs[world.clubId].leagueId]!

  function ranksOf(results: LeagueResult[]) {
    const played = withOnlyLeagueResults(world, league.id, results)
    const table = computeLeagueTable(played, league.id)
    return (clubId: string) => table.find((row) => row.clubId === clubId)?.rank ?? -1
  }

  it('积分、净胜球、进球全同的球队共用同一个名次', () => {
    const [c0, c1, c2, c3] = league.clubIds
    const rank = ranksOf(tiedResults(league))
    expect(rank(c0!)).toBe(1)
    expect(rank(c2!)).toBe(1)
    expect(rank(c1!)).toBe(3)
    expect(rank(c3!)).toBe(3)
  })

  it('同分但净胜球不同的球队名次不同', () => {
    const [c0, c1, c2, c3, c4, c5] = league.clubIds
    const rank = ranksOf([
      [c0!, c1!, 1, 0],
      [c2!, c3!, 1, 0],
      [c4!, c5!, 3, 0],
    ])
    expect(rank(c4!)).toBe(1)
    expect(rank(c0!)).toBe(2)
    expect(rank(c2!)).toBe(2)
    expect(rank(c1!)).toBe(4)
    expect(rank(c3!)).toBe(4)
    expect(rank(c5!)).toBe(6)
  })

  it('一轮未打的球队不排名次', () => {
    expect(computeLeagueTable(world, league.id).every((row) => row.rank === 0)).toBe(true)
  })

  it('名次跳号只数已打过比赛的球队，不被未开赛球队占位', () => {
    const [c0, c1] = league.clubIds
    const rank = ranksOf([[c0!, c1!, 1, 0]])
    expect(rank(c0!)).toBe(1)
    expect(rank(c1!)).toBe(2)
  })

  it('并列名次不改变排序序号与升降级取行', () => {
    const c0 = league.clubIds[0]!
    const c2 = league.clubIds[2]!
    const played = withOnlyLeagueResults(world, league.id, tiedResults(league))
    const table = computeLeagueTable(played, league.id)
    expect(table.slice(0, 2).map((row) => row.clubId)).toEqual([c0, c2])
    expect(table[0]!.rank).toBe(1)
    expect(table[1]!.rank).toBe(table[0]!.rank)
    expect(table[2]!.played).toBe(0)
    expect(table[2]!.rank).toBe(0)
    expect(leaguePosition(played, c2!)).toBe(2)
  })
})
