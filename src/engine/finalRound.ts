import { computeLeagueTable, fixtureDayOf, leagueRules, promotionPlaces } from '../domain'
import type { Fixture, League, MatchReport, WorldState } from '../domain'
import type { BackgroundGoal } from './backgroundStats'
import { simulateBackgroundFixture } from './match'
import { rankedScorers } from './seasonAwards'

function parallelGames(w: WorldState, current: Fixture) {
  return Object.values(w.fixtures).filter(f => f.competitionId === current.competitionId &&
    f.season === current.season && f.round === current.round && f.week === current.week &&
    f.status === 'scheduled' && fixtureDayOf(f) === fixtureDayOf(current) && f.id !== current.id)
}

interface Update extends BackgroundGoal {
  fixtureId: string
}

// 背景模拟会修改球员伤病及赛季数据。只为本轮参赛队建立可写副本。
function otherScores(w: WorldState, current: Fixture, minute: number) {
  const temp: WorldState = { ...w, players: {} }
  const events: Update[] = []
  const games = parallelGames(w, current).map(f => {
    for (const club of [w.clubs[f.homeId], w.clubs[f.awayId]]) {
      for (const id of club.squadIds) {
        const p = w.players[id]
        temp.players[id] = { ...p, seasonStats: { ...p.seasonStats } }
      }
    }
    const log: BackgroundGoal[] = []
    simulateBackgroundFixture(temp, { ...f }, log)
    const visible = log.filter(g => g.minute <= minute)
    events.push(...visible.map(g => ({ ...g, fixtureId: f.id })))
    const homeGoals = visible.filter(g => g.clubId === f.homeId).length
    return { id: f.id, homeId: f.homeId, awayId: f.awayId, homeGoals, awayGoals: visible.length - homeGoals }
  })
  events.sort((a, b) => b.minute - a.minute || a.fixtureId.localeCompare(b.fixtureId))
  return { games, events }
}

function zoneFor(w: WorldState, league: League) {
  const { direct, contenders } = promotionPlaces(w, league)
  const continental = league.tier === 1 && w.international ? leagueRules(league.countryCode).continental : 0
  const safe = league.clubIds.length - league.relegationSlots
  return (rank: number) => {
    if (rank <= direct) return '直接升级'
    if (rank <= direct + contenders) return '升级附加赛'
    if (rank === 1) return '争冠领跑'
    if (rank <= continental) return '洲际资格'
    if (rank > safe) return '降级区'
    if (league.relegationSlots && rank === safe) return '保级线'
    return ''
  }
}

function scoring(w: WorldState, league: League, report: MatchReport, events: Update[]) {
  const players = { ...w.players }
  function credit(id: string, field: 'goals' | 'assists') {
    const p = players[id]
    if (!p) return
    players[id] = { ...p, seasonStats: { ...p.seasonStats, [field]: p.seasonStats[field] + 1 } }
  }
  for (const g of [...report.goals, ...events]) {
    credit(g.scorerId, 'goals')
    if (g.assistId) credit(g.assistId, 'assists')
  }
  return rankedScorers({ ...w, players }, league.id).map(p => ({
    id: p.id, goals: p.seasonStats.goals, assists: p.seasonStats.assists,
  }))
}

function tableNow(w: WorldState, league: League, report: MatchReport, games: ReturnType<typeof otherScores>['games']) {
  const fixtures = { ...w.fixtures }
  for (const g of games) fixtures[g.id] = { ...fixtures[g.id], ...g, status: 'played' }
  const current = fixtures[report.fixtureId]
  fixtures[current.id] = { ...current, status: 'played', homeGoals: report.homeGoals, awayGoals: report.awayGoals }
  const prior = computeLeagueTable(w, league.id).map(r => r.clubId)
  const zone = zoneFor(w, league)
  return computeLeagueTable({ ...w, fixtures }, league.id).map((row, i) => ({
    ...row, rank: i + 1, change: prior.indexOf(row.clubId) - i, zone: zone(i + 1),
  }))
}

export function liveStandings(w: WorldState) {
  const report = w.lastMatch
  if (report?.status !== 'live') return null
  const f = w.fixtures[report.fixtureId]
  const league = w.leagues[w.clubs[w.clubId].leagueId]
  if (!league || !f || f.competitionId !== league.id || f.season !== w.season) return null
  if (f.round !== (league.clubIds.length - 1) * 2 || f.status !== 'live') return null
  const minute = report.currentMinute
  const { games, events } = otherScores(w, f, minute)
  const table = tableNow(w, league, report, games)
  return { minute, games, events, table, scorers: scoring(w, league, report, events) }
}
