import { continentalRewards } from './continentalRewards'
import { decide } from './domesticCup'
import { competitionWeeks, foreignDivision, leagueRules, nations } from '../domain'
import type { ContinentalCup, CupGame, CupTeam, WorldState } from '../domain'
import { createRng } from '../lib'
import { scheduleInternational } from './internationalMatch'

const dates = competitionWeeks.continental
const pairs = [[0, 3, 1, 2], [2, 0, 3, 1], [0, 1, 2, 3]]

/** 已完成的赛季使用真实积分榜冠军，初始年份才估算上届成绩。 */
function champion(w: WorldState, code: string): CupTeam {
  const prior = w.international?.pyramid?.[code]?.champion
  if (prior) {
    const team = [...foreignDivision(code), ...foreignDivision(code, 2)].find(t => t.id === prior)
    if (team) return team
  }
  const rng = createRng(w.seed, 'national-table', code, w.season - 1)
  const ranked = foreignDivision(code).map(team => {
    const points = Math.round(45 + (team.strength - 65) * 1.25 + rng.normal(0, 8))
    return { team, points }
  })
  return ranked.sort((a, b) => b.points - a.points)[0].team
}

export function participant(w: WorldState, id: string): CupTeam {
  const club = w.clubs[id]
  return { id, name: club.nameZh, strength: club.strength.overall }
}

function entrants(w: WorldState): CupTeam[] {
  const country = w.clubs[w.clubId].countryCode
  const rng = createRng(w.seed, 'continental-draw', w.season)
  const foreign = nations.filter(n => n.code !== country).map(n => champion(w, n.code))
  const first = Object.values(w.clubs).filter(c => c.tier === 1)
    .sort((a, b) => b.reputation - a.reputation).map(c => c.id)
  const prior = w.international?.qualified ?? []
  const seeds = [...new Set(prior.filter(id => w.clubs[id]))].slice(0, 5)
  const slots = prior.length ? Math.max(2, seeds.length) : leagueRules(country).continental
  for (const id of first) {
    if (seeds.length >= slots) break
    if (!seeds.includes(id)) seeds.push(id)
  }
  const teams = rng.shuffle(foreign).slice(0, 16 - seeds.length)
  rng.shuffle(seeds).forEach((id, index) => teams.splice(index * 4, 0, participant(w, id)))
  return teams
}

export function resolveTie(w: WorldState, game: CupGame, competition: string) {
  const result = decide(w, {
    id: [competition, w.season, w.week, game.home, game.away].join(':'),
    homeId: game.home, awayId: game.away, homeGoals: game.a, awayGoals: game.b, neutral: game.neutral,
  })
  game.winner = result.winnerId
  if (result.extra) game.extra = result.extra
  if (result.penalties) game.penalties = result.penalties
  return game
}

export function aggregate(w: WorldState, home: CupTeam, away: CupTeam, knockout: boolean, neutral = false): CupGame {
  const rng = createRng(w.seed, 'knockout', w.season, w.week, home.id, away.id)
  const delta = (home.strength - away.strength) / 30
  const a = rng.poisson(Math.max(0.3, (neutral ? 1.36 : 1.49) + delta))
  const b = rng.poisson(Math.max(0.3, (neutral ? 1.36 : 1.23) - delta))
  const game: CupGame = { week: w.week, home: home.id, away: away.id, a, b }
  if (neutral) game.neutral = true
  if (knockout) return resolveTie(w, game, 'continental')
  if (a !== b) game.winner = a > b ? home.id : away.id
  return game
}

function groupRound(w: WorldState, cup: ContinentalCup, round: number): CupGame[] {
  const result: CupGame[] = []
  const order = pairs[round % 3]
  for (let base = 0; base < 16; base += 4) {
    for (const i of [0, 2]) {
      const a = cup.teams[base + order[i]]
      const b = cup.teams[base + order[i + 1]]
      result.push(round < 3 ? aggregate(w, a, b, false) : aggregate(w, b, a, false))
    }
  }
  return result
}

function groupTable(cup: ContinentalCup, group: number): CupTeam[] {
  const rows = cup.teams.slice(group * 4, group * 4 + 4).map(team => {
    let points = 0
    let diff = 0
    for (const g of cup.games.slice(0, 48)) {
      if (g.home !== team.id && g.away !== team.id) continue
      diff += g.home === team.id ? g.a - g.b : g.b - g.a
      points += g.winner === team.id ? 3 : g.winner ? 0 : 1
    }
    return { team, points, diff }
  })
  return rows.sort((a, b) => b.points - a.points || b.diff - a.diff).slice(0, 2).map(r => r.team)
}

function knockoutRound(w: WorldState, cup: ContinentalCup, round: number): CupGame[] {
  let draw: CupTeam[]
  if (round === 6) {
    const [a, b, c, d] = [0, 1, 2, 3].map(i => groupTable(cup, i))
    draw = [a[0], b[1], c[0], d[1], b[0], a[1], d[0], c[1]]
  } else {
    draw = cup.games.slice(round === 7 ? -4 : -2).map(g => cup.teams.find(t => t.id === g.winner)!)
  }
  const games: CupGame[] = []
  for (let i = 0; i < draw.length; i += 2) games.push(aggregate(w, draw[i], draw[i + 1], true, draw.length === 2))
  return games
}

function seasonCup(w: WorldState) {
  const record = w.international
  if (!record || w.season < record.start) return undefined
  if (w.week === 1 && w.day === 1 && record.cup?.season !== w.season) {
    record.cup = { season: w.season, teams: entrants(w), games: [] }
  }
  return record.cup
}

export function continentalDay(w: WorldState): boolean {
  const cup = seasonCup(w)
  const round = dates.indexOf(w.week)
  if (!cup || round < 0 || w.day !== 3 || cup.season !== w.season) return false
  if (cup.games.length !== [0, 8, 16, 24, 32, 40, 48, 52, 54][round]) return false
  const games = round < 6 ? groupRound(w, cup, round) : knockoutRound(w, cup, round)
  const index = games.findIndex(g => g.home === w.clubId || g.away === w.clubId)
  if (index < 0) {
    cup.games.push(...games)
    if (games.length === 1) {
      cup.champion = games[0].winner
      continentalRewards(w, games[0], round + 1)
    }
    return false
  }
  const [mine] = games.splice(index, 1)
  const home = mine.home === w.clubId
  const opponent = cup.teams.find(t => t.id === (home ? mine.away : mine.home))!
  const fixtureId = 'continental:' + w.season + ':' + w.week
  scheduleInternational(w, { fixtureId, opponent, slot: cup.games.length + index }, home, round + 1)
  cup.games.push(...games)
  return true
}
