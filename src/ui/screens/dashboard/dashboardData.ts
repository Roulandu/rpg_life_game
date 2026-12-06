import { computeLeagueTable } from '../../../domain'
import type { Club, Fixture, GameEvent, League, LeagueTableRow, MatchReport, NewsItem, Player, WorldState } from '../../../domain'
import { selectPendingKeyMoments } from '../../../store'
import { formLabel, formOf, nextFixtureOf, opponentOfClub } from '../../gameHelpers'

export interface DashboardData {
  user: Player
  club: Club
  league: League
  table: LeagueTableRow[]
  position: number
  rank: number
  next: Fixture | undefined
  opponent: Club | null
  isHome: boolean
  opponentFormLabel: string
  last: MatchReport | null
  pendingMatch: boolean
  pendingCount: number
  resolvedMoments: number
  totalMoments: number
  todayEvents: GameEvent[]
  news: NewsItem[]
}

export function buildDashboardData(world: WorldState): DashboardData {
  const user = world.players[world.playerId]
  const club = world.clubs[world.clubId]
  const league = world.leagues[club.leagueId]
  const table = computeLeagueTable(world, league.id)
  const position = table.findIndex((item) => item.clubId === club.id) + 1
  const rank = table[position - 1]?.rank ?? 0
  const next = nextFixtureOf(world, club.id)
  const opponent = next ? opponentOfClub(world, next, club.id) : null
  const isHome = next?.homeId === club.id
  const opponentForm = opponent ? formOf(world, opponent.id) : []
  const opponentFormLabel = opponentForm.length > 0 ? opponentForm.map(formLabel).join('') : '尚无比赛'
  const last = world.lastMatch
  const pendingMatch = selectPendingKeyMoments(world)
  const moments = last?.keyMoments ?? []
  const pendingCount = moments.filter((moment) => !moment.outcome).length
  // 事件改成按天生成后，未处理的会挂两三天；这里取全部 open 事件，最新的排前面。
  const todayEvents = Object.values(world.events)
    .filter((event) => event.status === 'open')
    .sort((a, b) => (b.createdAtDay ?? 0) - (a.createdAtDay ?? 0))

  return {
    user,
    club,
    league,
    table,
    position,
    rank,
    next,
    opponent,
    isHome,
    opponentFormLabel,
    last,
    pendingMatch,
    pendingCount,
    resolvedMoments: moments.length - pendingCount,
    totalMoments: moments.length,
    todayEvents,
    news: world.news.slice(0, 3),
  }
}
