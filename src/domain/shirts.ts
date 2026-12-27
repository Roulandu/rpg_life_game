import { sealedNumbers, type WallEntry } from './legendWall'
import { z } from 'zod'
import type { Club, WorldState } from './types'

const shirt = z.number().int().min(1).max(99)
export const shirtSchema = z.object({
  club: z.string().min(1),
  byId: z.record(z.string(), shirt),
  changed: z.number().int().positive().optional(),
  declined: z.object({ season: z.number().int().positive(), week: z.number().int().positive() }).strict().optional(),
}).strict()

// 顺序与初始名册的门将、后卫、中场、前锋位置对应。替换同一席位时沿用空出的号码。
const defaults = [1, 13, 4, 5, 14, 15, 3, 12, 2, 22, 6, 16, 8, 17, 18, 10, 20, 11, 19, 7, 21, 9, 23]

export function initialShirts(club: Club, wall?: WallEntry[]) {
  const sealed = sealedNumbers(wall, club.id)
  const order = [...defaults, ...Array.from({ length: 76 }, (_, i) => i + 24)].filter(n => !sealed.has(n))
  if (order.length < club.squadIds.length) throw new Error('可注册球衣号码不足')
  const byId = Object.fromEntries(club.squadIds.map((id, i) => [id, order[i]]))
  return { club: club.id, byId }
}

type Registration = z.infer<typeof shirtSchema>

function validDates(w: WorldState, s: Registration) {
  if (s.changed && s.changed > w.season) return false
  const d = s.declined
  if (!d) return true
  if (d.week > w.totalWeeks || d.season > w.season) return false
  return d.season < w.season || d.week <= w.week
}

const side = z.array(z.object({ number: shirt })).refine(rows =>
  new Set(rows.map(p => p.number)).size === rows.length)
const squads = z.object({ home: side, away: side })

function validLiveNumbers(w: WorldState) {
  const m = w.lastMatch
  return m?.status !== 'live' || !m.lineups || squads.safeParse(m.lineups).success
}

function respectsWall(w: WorldState, s: Registration) {
  const sealed = w.office?.wall?.filter(e => e.club === s.club && e.number) ?? []
  return sealed.every(e => !Object.values(s.byId).includes(e.number!) ||
    (w.retired && e.player === w.playerId && s.byId[e.player] === e.number))
}

export function validShirts(w: WorldState) {
  const s = w.office?.shirts
  const ids = w.clubs[w.clubId]?.squadIds
  if (!s || s.club !== w.clubId || !ids?.includes(w.playerId)) return false
  if (!validLiveNumbers(w)) return false
  if (!validDates(w, s) || new Set(ids).size !== ids.length) return false
  if (!respectsWall(w, s)) return false
  return completeRegistration(w, s, ids)
}

function completeRegistration(w: WorldState, s: Registration, ids: string[]) {
  const numbers = Object.values(s.byId)
  return numbers.length === ids.length && new Set(numbers).size === ids.length &&
    ids.every(id => Object.hasOwn(s.byId, id) && w.players[id]?.clubId === w.clubId)
}

export function shirtOffer(w: WorldState, number: number) {
  const s = w.office?.shirts
  if (!s || !shirt.safeParse(number).success || s.club !== w.clubId || s.changed === w.season) return null
  if (sealedNumbers(w.office?.wall, s.club).has(number)) return null
  const holder = Object.keys(s.byId).find(id => s.byId[id] === number)
  if (!holder) return { holder, ready: true, score: 0, target: 0, waiting: false }
  if (holder === w.playerId || !w.players[holder]) return null
  return negotiation(w, s, holder)
}

function negotiation(w: WorldState, s: Registration, holder: string) {
  const waiting = s.declined?.season === w.season && s.declined.week === w.week
  const trust = w.relationships['rel:teammate:' + holder]?.trust ?? 45
  const apps = Math.min(25, w.office?.captaincy?.apps ?? 0)
  const target = w.players[holder].squadRole === 'star' ? 70 : 55
  const score = Math.floor(trust) + apps
  return { holder, ready: score >= target, score, target, waiting }
}
