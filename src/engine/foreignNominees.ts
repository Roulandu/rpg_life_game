import { computeLeagueTable, displayName, nations, positionGroup, round1, squadIdentities } from '../domain'
import type { LeagueTableRow, Nominee, WorldState } from '../domain'
import { createRng } from '../lib'
import { foreignCalendar } from './foreignStandings'

function roster(w: WorldState, code: string, club: string) {
  const base = squadIdentities(w.seed, club)
  const archive = w.departed?.[code]
  const home = w.loanHome
  const ids = home?.clubs[club]?.squadIds ?? archive?.clubs[club]?.squadIds
  if (!ids) return base
  return ids.flatMap(id => {
    if (id === w.playerId || w.retiredPlayers?.[id]) return []
    const p = home?.players[id] ?? archive?.players[id] ?? base.find(b => b.id === id)
    return p ? [p] : []
  })
}

function totals(w: WorldState, code: string, row: LeagueTableRow) {
  const rng = createRng(w.seed, 'award-stats', w.season, row.clubId)
  const players = roster(w, code, row.clubId)
  const entries = players.map(p => {
    const group = positionGroup(p.position)
    const factor = rng.float(0.4, 1.6)
    return { p, goals: 0, assists: 0, group, factor }
  })
  if (entries.length < 2) return []
  const shots = { FWD: 6, MID: 3, DEF: 1, GK: 0.02 }
  const passes = { FWD: 2, MID: 4, DEF: 1, GK: 0.1 }
  const scorers = entries.map(value => ({ value, weight: shots[value.group] * value.factor ** 3 }))
  const creators = entries.map(value => ({ value, weight: passes[value.group] * value.factor ** 2 }))
  for (let i = 0; i < row.goalsFor; i++) {
    const scorer = rng.weighted(scorers)
    scorer.goals++
    if (rng.chance(0.7)) rng.weighted(creators.filter(c => c.value !== scorer)).assists++
  }
  return entries
}

/** 背景国家只有球队赛果。按实际进球总数分配个人贡献，独立模拟不写入联赛统计。 */
export function foreignNominees(w: WorldState, code: string): Nominee[] {
  const { leagues, fixtures, teams } = foreignCalendar(w, code, true)
  const row = computeLeagueTable({ ...w, leagues, fixtures }, 'league:' + code + ':1')[0]
  const team = teams.get(row.clubId)!
  const continent = w.international?.cup
  const won = continent?.season === w.season && continent.champion === team.id
  return totals(w, code, row).map(({ p, goals, assists, factor }) => ({
    id: p.id, name: displayName(p), position: p.position, club: team.id, team: team.name, country: code,
    tier: 1, apps: Math.min(row.played, Math.round(row.played * (0.35 + factor * 0.42))), goals, assists,
    rating: round1(Math.min(9.5, 6.1 + factor * 0.28 + (goals * 0.55 + assists * 0.35) / row.played)),
    conceded: row.goalsAgainst, honors: won ? ['联赛冠军', '洲际杯冠军'] : ['联赛冠军'], background: true, score: 0,
  }))
}

export function internationalPool(w: WorldState) {
  const active = w.clubs[w.clubId].countryCode
  return nations.filter(n => n.code !== active).flatMap(n => foreignNominees(w, n.code))
}
