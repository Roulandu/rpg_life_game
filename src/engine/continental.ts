import { clamp, foreignDivision, nations, positionGroup } from '../domain'
import type { ContinentalCup, CupGame, CupTeam, WorldState } from '../domain'
import { createRng } from '../lib'
import { determineUserSelection } from './matchUser'

const dates = [3, 8, 13, 18, 24, 29, 33, 36, 37]
const pairs = [[0, 3, 1, 2], [2, 0, 3, 1], [0, 1, 2, 3]]

/** 非活跃联赛只计算上届争冠积分，不创建球员。 */
function champion(w: WorldState, code: string): CupTeam {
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
  const seeds = w.international?.qualified ?? first.slice(0, 4)
  const teams = rng.shuffle(foreign).slice(0, 12)
  for (const id of rng.shuffle(seeds)) teams.splice((teams.length - 12) * 4, 0, participant(w, id))
  return teams
}

export function aggregate(w: WorldState, home: CupTeam, away: CupTeam, knockout: boolean): CupGame {
  const rng = createRng(w.seed, 'knockout', w.season, w.week, home.id, away.id)
  const delta = (home.strength - away.strength) / 30
  const a = rng.poisson(Math.max(0.3, 1.49 + delta))
  const b = rng.poisson(Math.max(0.3, 1.23 - delta))
  const game: CupGame = { week: w.week, home: home.id, away: away.id, a, b }
  if (a !== b) game.winner = a > b ? home.id : away.id
  else if (knockout) game.winner = rng.chance(0.5) ? home.id : away.id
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
  for (let i = 0; i < draw.length; i += 2) games.push(aggregate(w, draw[i], draw[i + 1], true))
  return games
}

function personalResult(w: WorldState, cup: ContinentalCup, game: CupGame): void {
  const away = game.away === w.clubId
  const rng = createRng(w.seed, 'continental-player', w.season, w.week)
  const player = w.players[w.playerId]
  const { minutes } = determineUserSelection(w, w.clubs[w.clubId], rng)
  const chance = { GK: 0, DEF: 0.04, MID: 0.12, FWD: 0.23 }[positionGroup(player.position)]
  game.minutes = minutes
  game.goals = 0
  for (let i = 0; i < (away ? game.b : game.a); i++) {
    if (rng.chance(chance * minutes / 90)) game.goals++
  }
  player.fitness = clamp(player.fitness - Math.ceil(minutes / 6) - (away ? 5 : 0), 0, 100)
  const opposite = cup.teams.find(t => t.id === (away ? game.home : game.away))!
  w.news.unshift({
    id: 'continental:' + w.season + ':' + w.week, season: w.season, week: w.week, day: w.day, kind: 'match',
    title: '洲际杯 · ' + (away ? '客场对阵' : '主场迎战') + opposite.name,
    body: '主客比分 ' + game.a + '–' + game.b + '，出场 ' + minutes + ' 分钟，进球 ' + game.goals + ' 个。',
  })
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
  cup.games.push(...games)
  if (games.length === 1) cup.champion = games[0].winner
  const mine = games.find(g => g.home === w.clubId || g.away === w.clubId)
  if (mine) personalResult(w, cup, mine)
  return Boolean(mine)
}
