import { canHandOver, captainOrder, displayName, leadership } from '../domain'
import type { MatchReport, Player, WorldState } from '../domain'
import { appendEvent } from './matchReport'
import { adjustRoleTrust } from './relationships'

type Shift = { player: Player; from: number; to: number }

export function applyCaptaincy(w: WorldState, id: string) {
  const c = w.office?.captaincy
  if (!c) return null
  if (id === 'apply') {
    const { eligible } = leadership(w)
    if (!eligible) return null
    c.role = eligible
    return eligible === 'captain' ? '你成为了球队队长' : '你成为了球队副队长'
  }
  if (!c.role || c.duty || (id !== 'rally' && id !== 'discipline')) return null
  c.duty = id
  return id === 'rally' ? '下次带队将鼓舞队友' : '下次带队将严明纪律'
}

export function handOver(w: WorldState, id: string) {
  const m = w.lastMatch
  if (!m || !canHandOver(w, m, id)) return null
  m.bandPass = { minute: m.currentMinute, id }
  const text = '你把队长袖标交给了' + displayName(w.players[id])
  appendEvent(m, { type: 'info', minute: m.currentMinute, text, isUser: true })
  w.fixtures[m.fixtureId].report = m
  return text
}

function settleDuty(w: WorldState, report: MatchReport) {
  const c = w.office!.captaincy!
  if (!c.duty) return
  const rally = c.duty === 'rally'
  adjustRoleTrust(w, 'teammate', rally ? 2 : 0, rally ? -2 : 2)
  if (!rally) adjustRoleTrust(w, 'coach', 3)
  const text = rally ? '队长鼓舞队友，更衣室信任提升，紧张缓解。' : '队长严明纪律，主帅更加信任你，队友感到压力。'
  appendEvent(report, { type: 'info', minute: 90, text, isUser: true })
  delete c.duty
}

function intervals(w: WorldState, m: MatchReport, shifts: Shift[]) {
  const order = captainOrder(w)
  const rows: NonNullable<MatchReport['armband']> = []
  const times = new Set(shifts.flatMap(s => [s.from, s.to]))
  if (m.bandPass) times.add(m.bandPass.minute)
  for (const t of [...times].sort((a, b) => a - b)) {
    const active = new Set(shifts.filter(s => s.from <= t && t < s.to).map(s => s.player.id))
    const recipient = m.bandPass && t >= m.bandPass.minute ? m.bandPass.id : null
    const id = recipient && active.has(recipient) ? recipient : order.find(key => active.has(key))
    if (!id || rows.at(-1)?.id === id) continue
    rows.push({ id, minute: t, name: displayName(w.players[id]) })
  }
  return rows
}

function countMinutes(w: WorldState, m: MatchReport, rows: NonNullable<MatchReport['armband']>) {
  let minutes = 0
  for (const [i, row] of rows.entries()) {
    if (row.id === w.playerId) minutes += (rows[i + 1]?.minute ?? 90) - row.minute
    if (i && row.minute !== m.bandPass?.minute) {
      appendEvent(m, { type: 'info', minute: row.minute, text: row.name + '接过了队长袖标。' })
    }
  }
  return minutes
}

export function settleArmband(w: WorldState, m: MatchReport, shifts: Shift[]) {
  const c = w.office?.captaincy
  const match = m.season + ':' + m.fixtureId
  if (!c || c.last === match || w.international?.live?.tier || !shifts.length) return
  c.last = match
  if (m.userPlayed) c.apps++
  m.armband = intervals(w, m, shifts)
  const minutes = countMinutes(w, m, m.armband)
  if (!minutes) return
  c.games++
  c.minutes += minutes
  settleDuty(w, m)
}

export function leaveCaptaincy(w: WorldState) {
  const c = w.office?.captaincy
  if (c) w.office!.captaincy = { apps: 0, games: c.games, minutes: c.minutes }
}
