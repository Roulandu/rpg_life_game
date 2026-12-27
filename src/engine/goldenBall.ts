import { clamp, compareNominees, computeLeagueTable, displayName, goldenScore, round1 } from '../domain'
import type { Club, Nominee, Player, WorldState } from '../domain'
import { cupWinner } from './domesticCup'
import { internationalPool } from './foreignNominees'

function honors(w: WorldState, club: Club, champion: boolean) {
  const titles: Nominee['honors'] = []
  const cup = w.international?.cup
  if (champion) titles.push('联赛冠军')
  if (cupWinner(w) === club.id) titles.push('国内杯冠军')
  if (cup?.season === w.season && cup.champion === club.id) titles.push('洲际杯冠军')
  return titles
}

function localPlayer(p: Player, club: Club, conceded: number, titles: Nominee['honors']): Nominee {
  const s = p.seasonStats
  return {
    id: p.id, name: displayName(p), position: p.position, club: club.id, team: club.nameZh,
    country: club.countryCode, tier: club.tier === 1 ? 1 : 2, apps: s.appearances, goals: s.goals, assists: s.assists,
    rating: round1(clamp(s.ratingSum / Math.max(s.ratingCount, 1), 0, 10)), conceded,
    honors: titles, background: false, score: 0,
  }
}

function activePool(w: WorldState) {
  const pool: Nominee[] = []
  for (const league of Object.values(w.leagues)) {
    const table = computeLeagueTable(w, league.id)
    for (const row of table) {
      const club = w.clubs[row.clubId]
      const titles = honors(w, club, row === table[0] && row.played === w.totalWeeks)
      for (const id of club.squadIds) {
        const p = w.players[id]
        if (p?.seasonStats.appearances >= 12) pool.push(localPlayer(p, club, row.goalsAgainst, titles))
      }
    }
  }
  return pool
}

export function awardGoldenBall(w: WorldState) {
  const years = w.office?.goldenBalls
  if (!years || w.week < w.totalWeeks || years.some(y => y.season === w.season)) return
  const candidates = [...activePool(w), ...internationalPool(w)]
  for (const n of candidates) n.score = goldenScore(n)
  const ranking = candidates.sort(compareNominees).slice(0, 10)
  if (ranking.length !== 10) return
  years.unshift({ season: w.season, ranking })
  const player = w.players[w.playerId]
  const rank = ranking.findIndex(n => n.id === player.id)
  if (rank >= 0) {
    const rep = player.reputation
    rep.world = clamp(rep.world + (rank === 0 ? 5 : 1), 0, 100)
  }
  return ranking[0].id
}
