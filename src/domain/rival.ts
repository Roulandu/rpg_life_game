import { z } from 'zod'
import { overall } from './attributes'
import { selectLineup } from './lineup'
import type { Club, Player, WorldState } from './types'

const text = z.string().min(1).max(180)
const count = z.number().int().nonnegative()
export const rivalSchema = z.object({
  id: text, name: text, country: text, club: text, initial: z.number().min(0).max(100), since: count,
  wins: count, draws: count, losses: count, together: count, national: count,
  challenge: z.literal(true).optional(),
  arc: z.object({
    seen: z.array(text).max(4096).refine(ids => new Set(ids).size === ids.length),
    state: z.enum(['open', 'lost', 'rematch', 'peace', 'decline', 'avenged', 'failed']),
  }).strict().optional(),
  lastMatch: text.optional(), lastSeason: count.optional(), retired: count.optional(),
  honors: z.array(text).max(120), transfers: z.array(text).max(80), meetings: z.array(text).max(12),
}).strict()
export type Rival = z.infer<typeof rivalSchema>

function priority(p: Player, user: Player, clubs: WorldState['clubs'], starters: Set<string>, dates: Map<string, number>) {
  const compatriot = p.nationality === user.nationality ? 100 : 0
  const local = clubs[p.clubId].leagueId === clubs[user.clubId].leagueId ? 38 : 0
  const soon = Math.max(0, 20 - (dates.get(p.clubId) ?? 20)) * 0.5
  return compatriot + local + soon + (starters.has(p.id) ? 24 : 0) - 3 * Math.abs(p.age - user.age)
}

function scheduled(fixtures: WorldState['fixtures'], id: string) {
  const byClub = new Map<string, number>()
  for (const f of Object.values(fixtures)) {
    if (f.status !== 'scheduled' || (id !== f.homeId && id !== f.awayId)) continue
    const other = id === f.homeId ? f.awayId : f.homeId
    byClub.set(other, Math.min(byClub.get(other) ?? 99, f.week))
  }
  return byClub
}

/** 只从真正注册的对手选人。既有球员的国籍、能力和年龄不随玩家改变。 */
export function chooseRival(user: Player, clubs: Record<string, Club>, players: Record<string, Player>, season: number,
  fixtures: WorldState['fixtures']) {
  const dates = scheduled(fixtures, user.clubId)
  const opponents = Object.values(clubs).filter(c => c.id !== user.clubId && c.leagueId !== 'guest')
  const starters = new Set(opponents.flatMap(c => selectLineup(c, players).map(p => p.id)))
  const candidates = opponents.flatMap(c => c.squadIds.map(id => players[id])).filter(p => p && !p.isUser)
  const ranked = candidates.map(p => ({ p, score: priority(p, user, clubs, starters, dates) }))
  ranked.sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id))
  const p = ranked[0]?.p
  if (!p) return undefined
  const rival: Rival = {
    id: p.id, name: p.nameZh, country: p.nationality, club: clubs[p.clubId].nameZh, initial: overall(p), since: season,
    arc: { seen: [], state: 'open' }, wins: 0, draws: 0, losses: 0, together: 0, national: 0, honors: [], transfers: [], meetings: [],
  }
  return rival
}

export function trackedPlayer(w: WorldState, id: string): Player | undefined {
  return w.players[id] ?? w.loanHome?.players[id] ??
    Object.values(w.departed ?? {}).find(a => Object.hasOwn(a.players, id))?.players[id]
}

function validSource(w: WorldState, rival: Rival) {
  const projected = w.international?.pool?.players.filter(p => p.sourceId !== undefined) ?? []
  if (!projected.length) return true
  const p = projected[0]
  return projected.length === 1 && p.sourceId === rival.id && p.nameZh === rival.name &&
    w.international?.pool?.country === rival.country
}

function validPerson(w: WorldState, r: Rival) {
  if (r.retired !== undefined) {
    return !r.challenge && w.retiredPlayers?.[r.id]?.season === r.retired && !w.players[r.id]
  }
  const p = trackedPlayer(w, r.id)
  return p?.id === r.id && !p.isUser && p.nameZh === r.name && p.nationality === r.country
}

function validArc(r: Rival) {
  if (!r.arc || r.arc.state === 'open') return true
  if (!r.losses || !r.arc.seen.length) return false
  if (r.arc.state === 'avenged') return r.wins > 0 && r.arc.seen.length > 1
  return r.arc.state !== 'failed' || (r.draws + r.losses >= 2 && r.arc.seen.length > 1)
}

export function validRival(w: WorldState) {
  const r = w.office?.rival
  if (!r) return Object.keys(w.clubs).length < 2
  if (r.id === w.playerId || r.since > w.season || !validSource(w, r)) return false
  return validArc(r) && validPerson(w, r)
}
