import { z } from 'zod'
import { userEntryMinuteOf } from './matchMinutes'
import type { MatchReport, Player, WorldState } from './types'

const count = z.number().int().min(0).max(1000000)
export const captaincySchema = z.object({
  apps: count, games: count, minutes: count,
  role: z.enum(['captain', 'vice']).optional(),
  duty: z.enum(['rally', 'discipline']).optional(),
  last: z.string().min(1).max(180).optional(),
}).strict().refine(c => c.minutes <= c.games * 90 && c.minutes >= c.games && (!c.duty || !!c.role))

function seniority(p: Player) {
  return p.age * 2 + p.attributes.mental
}

export function captainOrder(w: WorldState) {
  const roster = w.clubs[w.clubId].squadIds.map(id => w.players[id]).filter(p => p && !p.isUser)
  const ids = roster.sort((a, b) => seniority(b) - seniority(a) || a.id.localeCompare(b.id)).map(p => p.id)
  const role = w.office?.captaincy?.role
  ids.splice(role === 'captain' ? 0 : role === 'vice' ? 1 : ids.length, 0, w.playerId)
  return ids
}

function vote(apps: number, coach: number, mates: number) {
  if (apps >= 12 && coach >= 75 && mates >= 55) return 'captain' as const
  if (apps >= 6 && coach >= 60 && mates >= 45) return 'vice' as const
}

export function leadership(w: WorldState) {
  const people = Object.values(w.relationships)
  const coach = people.find(r => r.role === 'coach')?.trust ?? 0
  const team = people.filter(r => r.role === 'teammate' && w.players[r.id.slice('rel:teammate:'.length)]?.clubId === w.clubId)
  const mates = team.reduce((sum, r) => sum + r.trust, 0) / Math.max(1, team.length)
  const record = w.office?.captaincy
  const next = vote(record?.apps ?? 0, coach, mates)
  const eligible = record?.role === 'captain' || record?.role === next ? undefined : next
  return { coach, mates, eligible }
}

export function captainChoices(w: WorldState, m: MatchReport) {
  if (w.international?.live?.tier || ![m.homeId, m.awayId].includes(w.clubId)) return []
  const side = m.homeId === w.clubId ? 'home' : 'away'
  const ids = new Set(m.lineups?.[side].map(p => p.id))
  if (!m.userPlayed || m.currentMinute < userEntryMinuteOf(m)) ids.delete(w.playerId)
  return captainOrder(w).filter(id => ids.has(id))
}

export function currentCaptain(w: WorldState, m: MatchReport) {
  const id = m.bandPass?.id ?? captainChoices(w, m)[0]
  return w.players[id]
}

export function canHandOver(w: WorldState, m: MatchReport, id: string) {
  const choices = captainChoices(w, m)
  return m.status === 'live' && !m.bandPass && m.currentMinute > userEntryMinuteOf(m) &&
    m.currentMinute < 90 && choices[0] === w.playerId && id !== w.playerId && choices.includes(id)
}

const handover = z.object({ id: z.string().min(1), minute: z.number().int().min(1).max(89) }).strict()

const record = z.array(handover.extend({
  minute: z.number().int().min(0).max(89), name: z.string().min(1).max(200),
})).min(1).max(90).refine(rows => rows.every((row, i) => i === 0 ? row.minute === 0 :
  row.minute > rows[i - 1].minute && row.id !== rows[i - 1].id))

function validHistory(m: MatchReport) {
  if (m.armband === undefined) return m.bandPass === undefined
  if (!record.safeParse(m.armband).success) return false
  const pass = m.bandPass
  return pass === undefined || (handover.safeParse(pass).success &&
    m.armband.some(row => row.id === pass.id && row.minute === pass.minute))
}

export function validCaptaincy(w: WorldState) {
  if (!w.office?.captaincy) return false
  const m = w.lastMatch
  if (!m) return true
  if (m.status !== 'live') return validHistory(m)
  if (m.armband !== undefined) return false
  if (m.bandPass === undefined) return true
  const pass = handover.safeParse(m.bandPass)
  if (!pass.success || pass.data.minute > m.currentMinute) return false
  return canHandOver(w, { ...m, currentMinute: pass.data.minute, bandPass: undefined }, pass.data.id)
}
