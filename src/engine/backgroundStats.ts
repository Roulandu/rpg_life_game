import { clamp, positionGroup, round1, selectLineup } from '../domain'
import type { Club, Fixture, Id, MatchGoal, MatchReport, Player, WorldState } from '../domain'
import type { Rng } from '../lib'
import { createRng } from '../lib'

import { settleArmband } from './captaincy'
import { rotations } from './rotations'

type Shift = ReturnType<typeof rotations>[number]

const GROUP_SHOT_WEIGHT: Record<'GK' | 'DEF' | 'MID' | 'FWD', number> = {
  FWD: 4.2,
  MID: 1.8,
  DEF: 0.45,
  GK: 0.02,
}

function shotWeight(player: Player): number {
  return GROUP_SHOT_WEIGHT[positionGroup(player.position)] * (0.5 + player.attributes.shooting / 100)
}

function passWeight(player: Player): number {
  const group = positionGroup(player.position)
  const base = group === 'MID' ? 1.5 : group === 'FWD' ? 1.2 : group === 'DEF' ? 0.55 : 0.08
  return base * (0.5 + player.attributes.passing / 100)
}

function ratingFor(rng: Rng, goals: number, assists: number): number {
  return round1(clamp(6.35 + rng.float(-0.35, 0.5) + goals * 0.55 + assists * 0.35, 4.6, 9.1))
}

function recordAppearance({ player, from, to }: Shift, goals: number, assists: number, rng: Rng): void {
  player.seasonStats.appearances += 1
  if (!from) player.seasonStats.starts += 1
  player.seasonStats.minutes += to - from
  player.seasonStats.ratingCount += 1
  player.seasonStats.ratingSum += ratingFor(rng, goals, assists)
}

function tallyById(goals: MatchGoal[], pick: (goal: MatchGoal) => Id | undefined): Map<Id, number> {
  const counts = new Map<Id, number>()
  for (const goal of goals) {
    const id = pick(goal)
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

/**
 * 主角那场比赛的双方首发也要留下场痕迹，否则队友页整季 0 出场。
 * 进球与助攻由 `matchFinalize.tallyGoalStats` 单独记，这里按每段在场时间记出场、分钟与评分。
 */
export function creditMatchStarters(world: WorldState, report: MatchReport): void {
  const rng = createRng(world.seed, 'matchline-stats', report.fixtureId)
  const scored = tallyById(report.goals, (goal) => goal.scorerId)
  const assisted = tallyById(report.goals, (goal) => goal.assistId)
  for (const side of ['home', 'away'] as const) {
    const club = world.clubs[side === 'home' ? report.homeId : report.awayId]
    const lineup = (report.lineups?.[side] ?? []).map(e => world.players[e.id]).filter(Boolean)
    const shifts = rotations(world, club, lineup, rng, report)
    if (club.id === world.clubId) settleArmband(world, report, shifts)
    for (const shift of shifts) {
      const id = shift.player.id
      if (id !== world.playerId) recordAppearance(shift, scored.get(id) ?? 0, assisted.get(id) ?? 0, rng)
    }
  }
}

function pickBy(rng: Rng, candidates: Player[], weightOf: (player: Player) => number): Player {
  return rng.weighted(candidates.map((player) => ({ value: player, weight: weightOf(player) })))
}

export interface BackgroundGoal {
  minute: number
  clubId: Id
  scorerId: Id
  assistId?: Id
}

function tallySide(world: WorldState, club: Club, goals: number, rng: Rng, log?: BackgroundGoal[]): void {
  const lineup = selectLineup(club, world.players)
  if (lineup.length === 0) return

  const shifts = rotations(world, club, lineup, rng)
  const scored = new Map<Id, number>()
  const assisted = new Map<Id, number>()
  for (let index = 0; index < goals; index += 1) {
    const minute = rng.int(1, 90)
    const active = shifts.filter(s => s.from < minute && s.to >= minute).map(s => s.player)
    const scorer = pickBy(rng, active, shotWeight)
    scored.set(scorer.id, (scored.get(scorer.id) ?? 0) + 1)
    let assistId: Id | undefined
    const passers = active.filter((player) => player.id !== scorer.id)
    if (passers.length > 0 && rng.chance(0.7)) {
      const assister = pickBy(rng, passers, passWeight)
      assistId = assister.id
      assisted.set(assister.id, (assisted.get(assister.id) ?? 0) + 1)
    }
    log?.push({ minute, clubId: club.id, scorerId: scorer.id, assistId })
  }

  for (const shift of shifts) {
    const player = shift.player
    const count = scored.get(player.id) ?? 0
    const assists = assisted.get(player.id) ?? 0
    player.seasonStats.goals += count
    player.seasonStats.assists += assists
    recordAppearance(shift, count, assists, rng)
  }
}

export function applyBackgroundMatchStats(
  world: WorldState,
  fixture: Fixture,
  homeClub: Club,
  awayClub: Club,
  log?: BackgroundGoal[],
): void {
  const rng = createRng(world.seed, 'background-stats', fixture.id)
  tallySide(world, homeClub, fixture.homeGoals ?? 0, rng, log)
  tallySide(world, awayClub, fixture.awayGoals ?? 0, rng, log)
}
