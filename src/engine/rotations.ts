import { displayName, positionGroup, userEntryMinuteOf } from '../domain'
import type { Club, MatchReport, Player, WorldState } from '../domain'
import type { Rng } from '../lib'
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
  return report?.goals.reduce((last, goal) =>
    goal.scorerId === p.id || goal.assistId === p.id ? Math.max(last, goal.minute) : last, 0) ?? 0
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
    shifts.push({ player: sub, from: minute, to: 90 })
    if (report) appendEvent(report, {
      minute, type: 'sub', side: club.id === report.homeId ? 'home' : 'away',
      text: displayName(sub) + ' 换下 ' + displayName(outgoing.player) + '。',
    })
  }
  return shifts
}
