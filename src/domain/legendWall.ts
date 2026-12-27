import { z } from 'zod'
import { seasons } from './museum'
import type { WorldState } from './types'

const n = z.number().int().nonnegative()
const text = z.string().min(1).max(180)
const entry = z.object({
  player: text, name: text, club: text, team: text, season: n, years: n.min(4), apps: n.min(90),
  titles: n, contributions: n, rating: z.number().min(0).max(10), support: z.number().min(45).max(100),
  number: n.min(1).max(99).optional(), stand: text.optional(),
}).strict()
export const wallSchema = z.array(entry)
export type WallEntry = z.infer<typeof entry>
export type Ceremony = 'join' | 'seal' | 'stand'

function merit(row: Pick<WallEntry, 'titles' | 'contributions' | 'rating'>) {
  return row.titles > 0 || row.contributions >= 20 || row.rating >= 6.5
}

function completeYears(w: WorldState) {
  const mixed = new Set((w.office?.transfers ?? [])
    .filter(t => ['签约', '租借', '归队', '免签报到'].includes(t.kind) && t.fromId !== t.toId)
    .map(t => t.season))
  return seasons(w).filter(s => s.season < w.season && !mixed.has(s.season) && s.clubId === w.clubId && s.appearances > 0)
}

export function wallProgress(w: WorldState) {
  const rows = completeYears(w)
  const apps = rows.reduce((v, s) => v + s.appearances, 0)
  const contributions = rows.reduce((v, s) => v + s.goals + s.assists, 0)
  const rated = rows.reduce((v, s) => v + s.appearances * (s.averageRating ?? 0), 0)
  const rating = apps ? Math.floor(rated * 100 / apps) / 100 : 0
  const trophies = rows.flatMap(s => s.awards.filter(a => a.endsWith('冠军') && a !== '世界大赛冠军'))
  const trust = Object.values(w.relationships).find(r => r.role === 'fan')?.trust ?? 0
  const support = Math.floor(Math.max(trust, w.players[w.playerId].reputation.fanbase))
  const record = { years: rows.length, apps, contributions, titles: trophies.length, rating, support }
  const qualifies = rows.length >= 4 && apps >= 90 && support >= 45 && merit(record)
  return { ...record, qualifies }
}

export function sealedNumbers(wall: WallEntry[] | undefined, club: string) {
  return new Set((wall ?? []).flatMap(e => e.club === club && e.number ? [e.number] : []))
}

export function stadiumCaption(w: WorldState, id: string, fallback: string) {
  const stand = w.office?.wall?.find(e => e.club === id && e.stand)?.stand
  const ground = w.clubs[id]?.stadium ?? fallback
  return stand ? ground + ' · ' + stand : ground
}

export function ceremonies(w: WorldState): Ceremony[] {
  const wall = w.office?.wall
  if (!wall || w.pendingDayPlan || w.lastMatch?.status === 'live') return []
  const row = wall.find(e => e.club === w.clubId && e.player === w.playerId)
  const stats = wallProgress(w)
  if (!row) return stats.qualifies ? ['join'] : []
  return w.retired ? retirementHonors(w, wall, row, stats) : []
}

function retirementHonors(w: WorldState, wall: WallEntry[], row: WallEntry, stats: ReturnType<typeof wallProgress>) {
  const actions: Ceremony[] = []
  if (!row.number && stats.apps >= 120 && w.office?.shirts?.byId[w.playerId]) actions.push('seal')
  if (stats.apps >= 150 && stats.years >= 6 && !wall.some(e => e.club === w.clubId && e.stand)) actions.push('stand')
  return actions
}

function validHonor(w: WorldState, e: WallEntry) {
  if (!merit(e) || e.season > w.season || (e.number && e.apps < 120)) return false
  if (e.stand && (e.apps < 150 || e.years < 6 || e.stand !== e.name + '看台')) return false
  return validWearer(w, e)
}

function validWearer(w: WorldState, e: WallEntry) {
  if (e.player !== w.playerId || (!e.number && !e.stand)) return true
  return w.retired && e.club === w.clubId && (!e.number || w.office?.shirts?.byId[w.playerId] === e.number)
}

export function validWall(w: WorldState) {
  const wall = w.office?.wall
  if (!wall || !wall.every(e => validHonor(w, e))) return false
  const keys = wall.flatMap(e => [
    e.club + ':player:' + e.player,
    ...(e.number ? [e.club + ':shirt:' + e.number] : []),
    ...(e.stand ? [e.club + ':stand'] : []),
  ])
  return new Set(keys).size === keys.length
}
