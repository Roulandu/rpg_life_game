import { z } from 'zod'
import { nations } from './international'
import type { WorldState } from './types'

const count = z.number().int().nonnegative()
const text = z.string().min(1).max(160)
const country = z.string().refine(code => nations.some(n => n.code === code))
const partner = z.object({
  id: text, name: text, birth: count, since: count, weeks: count, bond: count.max(100), married: count.optional(),
}).strict()
const child = z.object({ id: text, name: text, birth: count, joined: count }).strict()
const memory = z.object({ season: count, week: count.min(1).max(38), text, private: z.boolean() }).strict()
export const familySchema = z.object({
  romance: z.boolean(), partner: partner.optional(), children: z.array(child).max(2),
  visits: count, memories: z.array(memory).max(24), last: count.optional(), reviewed: count.optional(),
  home: country.optional(), apart: z.boolean().optional(), apartWeeks: count.optional(),
  retirement: z.enum(['home', 'community']).optional(),
}).strict()
export type Household = z.infer<typeof familySchema>
export type FamilyChoice = 'enable' | 'disable' | 'meet' | 'date' | 'marry' | 'child' | 'visit' | 'apart' | 'move' | 'home' | 'community'

export function familyWeek(w: WorldState) {
  return w.season * w.totalWeeks + w.week - 1
}

function romanceChoices(d: Household): FamilyChoice[] {
  const p = d.partner
  if (!p) return ['meet']
  const options: FamilyChoice[] = ['date']
  if (p.married === undefined && p.weeks >= 4 && p.bond >= 70) options.push('marry')
  const last = d.children.at(-1)
  if (p.married !== undefined && p.weeks - p.married >= 12 && p.bond >= 70 &&
    d.children.length < 2 && (!last || p.weeks - last.joined >= 38)) options.push('child')
  return options
}

function activeChoices(w: WorldState, d: Household) {
  const options: FamilyChoice[] = []
  const free = d.last !== familyWeek(w)
  if (free) options.push('visit')
  if (w.players[w.playerId].age >= 18) {
    options.push(d.romance ? 'disable' : 'enable')
    if (free && d.romance) options.push(...romanceChoices(d))
  }
  if (d.home && d.home !== w.clubs[w.clubId].countryCode) {
    if (!d.apart) options.push('apart')
    if (w.finance.balance >= 50000) options.push('move')
  }
  return options
}

export function familyOptions(w: WorldState): FamilyChoice[] {
  const d = w.office?.family
  if (!d || w.pendingDayPlan || w.lastMatch?.status === 'live') return []
  if (!w.retired) return activeChoices(w, d)
  const options: FamilyChoice[] = d.retirement ? [] : ['home', 'community']
  if (d.romance) options.push('disable')
  return options
}

function validPartner(w: WorldState, d: Household) {
  const p = d.partner
  if (!p) return !d.children.length
  const player = w.players[w.playerId]
  if (p.birth !== player.birthYear || p.since - p.birth < 18 || p.since > w.season) return false
  if (p.id !== 'partner:' + player.id || p.weeks > (w.season - p.since) * 38 + w.week) return false
  if (p.married !== undefined && (p.married < 4 || p.married > p.weeks)) return false
  return d.children.every((c, i) => c.id === 'child:' + player.id + ':' + i && p.married !== undefined &&
    c.birth >= p.since && c.birth <= w.season && c.joined >= p.married + 12 && c.joined <= p.weeks &&
    (i === 0 || c.joined - d.children[i - 1].joined >= 38))
}

export function validFamily(w: WorldState) {
  const d = w.office?.family
  const p = w.players[w.playerId]
  if (!d || !p || (d.romance && p.age < 18) || (d.retirement && !w.retired)) return false
  return consistentHome(w, d) && validPartner(w, d)
}

function consistentHome(w: WorldState, d: Household) {
  if (d.apart && (!d.home || d.home === w.clubs[w.clubId]?.countryCode)) return false
  return (d.last ?? 0) <= familyWeek(w) && (d.reviewed ?? 0) <= familyWeek(w)
}
