import { supportFor, displayName, positionGroup, userEntryMinuteOf } from '../domain'
import type { Club, MatchReport, Player, WorldState } from '../domain'
import type { Rng } from '../lib'
import { createRng } from '../lib'
import { pickInjuryKind } from './matchGoals'
import { appendEvent } from './matchReport'

interface Shift {
  player: Player
  from: number
  to: number
}

function reserveFor(bench: Player[], p: Player): Player | undefined {
  const candidate = bench.find(r => r.position === p.position)
    ?? bench.find(r => positionGroup(r.position) === positionGroup(p.position))
    ?? bench.find(r => r.position !== 'GK')
  if (candidate) bench.splice(bench.indexOf(candidate), 1)
  return candidate
}

function playerShift(report: MatchReport, player: Player, bench: Player[], shifts: Shift[]): void {
  const from = userEntryMinuteOf(report)
  if (from > 0) {
    const starter = reserveFor(bench, player)
    if (starter) shifts.push({ player: starter, from: 0, to: from })
  }
  const to = from + report.userMinutes
  shifts.push({ player, from, to })
  if (to < 90) {
    const replacement = reserveFor(bench, player)
    if (replacement) shifts.push({ player: replacement, from: to, to: 90 })
  }
}

function lastAction(report: MatchReport | undefined, p: Player): number {
  const handover = report?.bandPass
  const received = handover?.id === p.id ? handover.minute + 1 : 0
  return report?.goals.reduce((last, goal) =>
    goal.scorerId === p.id || goal.assistId === p.id || goal.celebration?.partner === p.id
      ? Math.max(last, goal.minute) : last, received) ?? 0
}

function injuryExit(world: WorldState, outgoing: Shift, report?: MatchReport) {
  const player = outgoing.player
  const rng = createRng(world.seed, 'injury-exit', world.season, world.week, world.day, player.id)
  const support = supportFor(player)
  if (!rng.chance((player.age >= 32 ? 0.055 : 0.035) * support.risk)) return
  const kind = pickInjuryKind(rng)
  const daysLeft = Math.max(1, Math.round(rng.int(3, 21) * support.days))
  player.injury = { kind, daysLeft, severity: daysLeft > 12 ? 2 : 1 }
  if (report) appendEvent(report, {
    minute: outgoing.to, type: 'injury', side: player.clubId === report.homeId ? 'home' : 'away',
    text: displayName(player) + ' 因' + kind + '离场，预计休战 ' + daysLeft + ' 天。',
  })
}

/** 直播已写入的进球和助攻必须发生在换下之前。背景赛按当时场上的球员分配进球。 */
export function rotations(world: WorldState, club: Club, lineup: Player[], rng: Rng, report?: MatchReport): Shift[] {
  const active = new Set(lineup.map(p => p.id))
  const bench = club.squadIds.map(id => world.players[id])
    .filter(p => !active.has(p.id) && !p.injury && !p.isUser)
  const starters = lineup.filter(p => !p.isUser)
  const shifts = starters.map(player => ({ player, from: 0, to: 90 }))
  const user = lineup.find(p => p.isUser)
  if (report && user) playerShift(report, user, bench, shifts)
  const choices = shifts.filter(s => s.to === 90 && !s.from && !s.player.isUser && s.player.position !== 'GK')
  for (const outgoing of rng.shuffle(choices).slice(0, 3)) {
    const minute = Math.max(rng.int(56, 83), lastAction(report, outgoing.player))
    if (minute >= 90) continue
    const sub = reserveFor(bench, outgoing.player)
    if (!sub) continue
    outgoing.to = minute
    injuryExit(world, outgoing, report)
    shifts.push({ player: sub, from: minute, to: 90 })
    if (report) appendEvent(report, {
      minute, type: 'sub', side: club.id === report.homeId ? 'home' : 'away',
      text: displayName(sub) + ' 换下 ' + displayName(outgoing.player) + '。',
    })
  }
  return shifts
}
