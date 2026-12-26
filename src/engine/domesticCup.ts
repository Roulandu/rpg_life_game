import type { Fixture, WorldState } from '../domain'
import { clamp, competitionWeeks } from '../domain'
import { createRng, type Rng } from '../lib'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'

const WEEKS = competitionWeeks.domestic
function cupId(world: WorldState) {
  return 'cup:' + world.clubs[world.clubId].countryCode
}

function enterRound(world: WorldState, round: number, clubs: string[]): void {
  const order = createRng(world.seed, cupId(world), world.season, round).shuffle(clubs)
  const week = WEEKS[round - 1]
  for (let i = 0; i < order.length; i += 2) {
    const id = `${cupId(world)}:${world.season}:${round}:${i / 2}`
    const a = world.clubs[order[i]]
    const b = world.clubs[order[i + 1]]
    const [home, away] = a.tier < b.tier ? [b, a] : [a, b]
    world.fixtures[id] = {
      ...(round === WEEKS.length ? { neutral: true } : {}),
      id, competitionId: cupId(world), season: world.season, week, round, day: 3,
      homeId: home.id, awayId: away.id, status: 'scheduled', report: null,
    }
  }
}

function shootout(rng: Rng): [number, number] {
  let home = 0
  let away = 0
  for (let kick = 1; kick <= 5; kick++) {
    if (rng.chance(0.76)) home++
    if (home - away > 6 - kick || away - home > 5 - kick) break
    if (rng.chance(0.76)) away++
    if (Math.abs(home - away) > 5 - kick) break
  }
  return suddenDeath(rng, home, away)
}

function suddenDeath(rng: Rng, home: number, away: number): [number, number] {
  for (let pair = 0; home === away && pair < 20; pair++) {
    if (rng.chance(0.76)) home++
    if (rng.chance(0.76)) away++
  }
  if (home === away) return rng.chance(0.5) ? [home + 1, away] : [home, away + 1]
  return [home, away]
}

/** 常规时间的比分和进球明细不变，加时、点球分开记。 */
type Tie = Pick<Fixture, 'id' | 'homeId' | 'awayId' | 'homeGoals' | 'awayGoals' | 'neutral'>
export function decide(world: WorldState, f: Tie): NonNullable<Fixture['decider']> {
  const home = f.homeGoals!
  const away = f.awayGoals!
  if (home !== away) return { winnerId: home > away ? f.homeId : f.awayId }
  const rng = createRng(world.seed, 'cup-extra', f.id)
  const extra: [number, number] = [rng.poisson(f.neutral ? 0.405 : 0.43), rng.poisson(f.neutral ? 0.405 : 0.38)]
  const penalties = extra[0] === extra[1] ? shootout(rng) : undefined
  const [a, b] = penalties ?? extra
  return { winnerId: a > b ? f.homeId : f.awayId, extra, penalties }
}

function announce(world: WorldState, f: Fixture): void {
  const winner = f.decider!.winnerId
  const final = f.round === WEEKS.length
  const involved = [f.homeId, f.awayId].includes(world.clubId)
  if (!involved && !final) return
  const won = winner === world.clubId
  const club = world.clubs[winner]
  const title = final ? '国内杯冠军' : `国内杯第 ${f.round} 轮`
  if (won) {
    const bonus = final ? 1500000 : 50000 * f.round
    settleCash(world.finance, bonus)
    pushFinanceLedger(world, 'bonus', bonus, title + '奖金')
    const rep = world.players[world.playerId].reputation
    rep.national = clamp(rep.national + (final ? 5 : 1), 0, 100)
  }
  world.news.unshift({
    id: 'news:' + f.id, season: world.season, week: f.week, day: 3, title,
    body: club.nameZh + (final ? '捧起冠军奖杯。' : '晋级下一轮。'),
    kind: final ? 'award' : 'match',
  })
}

function nextRound(world: WorldState, played: Fixture[], round: number): void {
  const winners = played.map(f => f.decider!.winnerId)
  if (round === 1) {
    const used = new Set(played.flatMap(f => [f.homeId, f.awayId]))
    for (const club of Object.values(world.clubs)) {
      if (club.countryCode === world.clubs[world.clubId].countryCode && !used.has(club.id)) winners.push(club.id)
    }
  }
  if (winners.length > 1) enterRound(world, round + 1, winners)
}

export function settleCupDay(world: WorldState, silent = false): void {
  if (world.season < (world.cupStartSeason ?? Infinity)) return
  if (world.week === 1 && world.day === 1) {
    const lower = Object.values(world.clubs)
      .filter(c => c.countryCode === world.clubs[world.clubId].countryCode && c.tier === 2).map(c => c.id).sort()
    const qualifiers = createRng(world.seed, 'qualifiers', world.season).shuffle(lower).slice(0, 16)
    enterRound(world, 1, qualifiers)
    return
  }
  if (world.day !== 3 || !WEEKS.includes(world.week)) return
  const round = WEEKS.indexOf(world.week) + 1
  const games = Object.values(world.fixtures).filter(f => f.competitionId === cupId(world) && f.round === round)
  if (!games.length || games.some(f => f.status !== 'played' || f.decider)) return
  for (const game of games) {
    game.decider = decide(world, game)
    if (!silent) announce(world, game)
  }
  nextRound(world, games, round)
}

export function cupWinner(world: WorldState): string | undefined {
  return world.fixtures[`${cupId(world)}:${world.season}:${WEEKS.length}:0`]?.decider?.winnerId
}
