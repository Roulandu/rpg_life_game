import type { Id, LeagueTableRow, WorldState } from './types'

function emptyRow(clubId: Id): LeagueTableRow {
  return {
    clubId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    form: [],
    rank: 0,
  }
}

function playedFixtures(world: WorldState, leagueId: Id, season: number) {
  return Object.values(world.fixtures)
    .filter(
      (fixture) =>
        fixture.competitionId === leagueId &&
        fixture.season === season &&
        fixture.status === 'played' &&
        fixture.homeGoals != null &&
        fixture.awayGoals != null,
    )
    .sort((a, b) => a.week - b.week || a.id.localeCompare(b.id))
}

function applyFixture(home: LeagueTableRow, away: LeagueTableRow, homeGoals: number, awayGoals: number): void {
  home.played += 1
  away.played += 1
  home.goalsFor += homeGoals
  home.goalsAgainst += awayGoals
  away.goalsFor += awayGoals
  away.goalsAgainst += homeGoals

  if (homeGoals > awayGoals) {
    home.won += 1
    away.lost += 1
    home.points += 3
    home.form.push('W')
    away.form.push('L')
  } else if (homeGoals < awayGoals) {
    away.won += 1
    home.lost += 1
    away.points += 3
    home.form.push('L')
    away.form.push('W')
  } else {
    home.drawn += 1
    away.drawn += 1
    home.points += 1
    away.points += 1
    home.form.push('D')
    away.form.push('D')
  }
}

function byRanking(a: LeagueTableRow, b: LeagueTableRow): number {
  if (b.points !== a.points) return b.points - a.points
  const aGd = a.goalsFor - a.goalsAgainst
  const bGd = b.goalsFor - b.goalsAgainst
  if (bGd !== aGd) return bGd - aGd
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor
  return a.clubId < b.clubId ? -1 : a.clubId > b.clubId ? 1 : 0
}

/** clubId 只是打散用的确定性尾巴，不是排名判据，所以三项判据全同即视为并列。 */
function tieKey(row: LeagueTableRow): string {
  return `${row.points}:${row.goalsFor - row.goalsAgainst}:${row.goalsFor}`
}

/**
 * 标准赛制名次：同组共用名次、后续跳号（1、2、2、4）。
 * 一场未打的球队排在表里只因排序需要，不占名次，所以只在已开赛的行里编号。
 */
function assignRanks(rows: LeagueTableRow[]): void {
  let ranked = 0
  let rank = 0
  let previousKey: string | null = null
  for (const row of rows) {
    if (row.played === 0) {
      row.rank = 0
      continue
    }
    ranked += 1
    const key = tieKey(row)
    if (key !== previousKey) {
      rank = ranked
      previousKey = key
    }
    row.rank = rank
  }
}

export function computeLeagueTable(
  world: WorldState,
  leagueId: Id,
  season = world.season,
): LeagueTableRow[] {
  const league = world.leagues[leagueId]
  if (!league) return []
  const rows = new Map<Id, LeagueTableRow>()
  for (const clubId of league.clubIds) rows.set(clubId, emptyRow(clubId))

  for (const fixture of playedFixtures(world, leagueId, season)) {
    const home = rows.get(fixture.homeId)
    const away = rows.get(fixture.awayId)
    if (!home || !away) continue
    applyFixture(home, away, fixture.homeGoals ?? 0, fixture.awayGoals ?? 0)
  }

  const result = [...rows.values()]
  for (const row of result) row.form = row.form.slice(-5)
  result.sort(byRanking)
  assignRanks(result)
  return result
}

/** 被两支及以上球队共用的名次，UI 据此标出并列。 */
export function tiedLeagueRanks(rows: LeagueTableRow[]): Set<number> {
  const counts = new Map<number, number>()
  for (const row of rows) {
    if (row.rank > 0) counts.set(row.rank, (counts.get(row.rank) ?? 0) + 1)
  }
  return new Set([...counts].filter(([, count]) => count > 1).map(([rank]) => rank))
}

export function leaguePosition(world: WorldState, clubId: Id, season = world.season): number {
  const club = world.clubs[clubId]
  if (!club) return 0
  const table = computeLeagueTable(world, club.leagueId, season)
  const index = table.findIndex((row) => row.clubId === clubId)
  return index < 0 ? 0 : index + 1
}

export function goalDifference(row: LeagueTableRow): number {
  return row.goalsFor - row.goalsAgainst
}
