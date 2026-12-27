import { z } from 'zod'
import { familyWeek } from './family'
import type { WorldState } from './types'

const n = z.number().int().nonnegative()
const mark = n.max(100)
const duty = z.object({ due: n, fee: n.min(40000).max(80000).multipleOf(400) }).strict()
export const fameSchema = z.object({
  route: z.enum(['quiet', 'star']).optional(), changed: n.optional(), reviewed: n.optional(),
  exposure: mark, privacy: mark, done: n, missed: n, shield: n.optional(),
  duty: duty.optional(), request: n.optional(), asked: n.optional(), booked: n.optional(),
  history: z.array(z.string().min(1).max(190)).max(20),
}).strict()
export type Fame = z.infer<typeof fameSchema>
export type FameChoice = 'quiet' | 'star' | 'shield' | 'attend' | 'help' | 'decline'

function routeOptions(d: Fame, now: number): FameChoice[] {
  if (d.duty) return []
  if (d.changed !== undefined && now - d.changed < 4) return []
  if (!d.route) return ['quiet', 'star']
  return d.route === 'quiet' ? ['star'] : ['quiet']
}

export function fameOptions(w: WorldState) {
  const d = w.office?.fame
  if (!d || w.retired || w.pendingDayPlan || w.lastMatch?.status === 'live') return []
  return activeOptions(w, d)
}

function activeOptions(w: WorldState, d: Fame) {
  const now = familyWeek(w)
  const options = routeOptions(d, now)
  if (d.privacy < 100 && d.shield !== now) options.push('shield')
  if (d.duty && d.duty.due >= now && w.players[w.playerId].fitness >= 15) options.push('attend')
  if (d.request && d.request >= now) {
    if (w.finance.balance >= 25000) options.push('help')
    options.push('decline')
  }
  return options
}

function validDeadline(d: Fame, now: number) {
  if (d.duty && (d.route !== 'star' || d.booked === undefined || d.duty.due !== d.booked + 1 || d.duty.due < now)) return false
  if (d.request !== undefined && (d.asked === undefined || d.request !== d.asked + 2 || d.request < now)) return false
  return true
}

export function validFame(w: WorldState) {
  const d = w.office?.fame
  if (!d || Boolean(d.route) !== (d.changed !== undefined)) return false
  const now = familyWeek(w)
  const stamps = [d.changed, d.shield, d.reviewed, d.asked, d.booked]
  return stamps.every(week => week === undefined || week <= now) && validDeadline(d, now)
}
