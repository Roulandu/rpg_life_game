import { overall } from './attributes'
import { z } from 'zod'
import { MOVES } from './moves'
import { moveById, moveFitsPosition, moveLevelOf } from './moveQueries'
import type { Player, WorldState } from './types'

const n = z.number().int().nonnegative()
const stamp = { season: n, week: n.min(1).max(38) }
const attempt = z.object({
  ...stamp, fixture: z.string().min(1), minute: n.max(120), option: z.string().min(1),
  success: z.boolean(), goal: z.boolean(),
}).strict().refine(a => !a.goal || a.success)
const student = z.object({ ...stamp, id: z.string().min(1), name: z.string().min(1), club: z.string().min(1) }).strict()

export function signatureName(name: string) {
  return typeof name === 'string' && /^[\p{L}\p{N}]{2,12}$/u.test(name) && !MOVES.some(m => m.nameZh === name)
}

const design = z.object({
  ...stamp, name: z.string().refine(signatureName), first: z.string(), second: z.string(),
  uses: n, successes: n, goals: n, debut: attempt.optional(), breakthrough: attempt.optional(),
  recent: z.array(attempt).max(20), students: z.array(student).max(60),
}).strict()
export const signatureSchema = z.object({ design: design.optional() }).strict()
export type Signature = z.infer<typeof design>

export function signatureMoves(p: Player) {
  return MOVES.filter(m => [1, 2, 3].includes(moveLevelOf(p, m.id)))
}

export function signaturePupils(w: WorldState) {
  const d = w.office?.signature?.design
  if (!d?.breakthrough || d.students.some(s => s.season === w.season)) return []
  const taught = new Set(d.students.map(s => s.id))
  const younger = (p: Player) => p.age <= 23 && p.age < w.players[w.playerId].age
  const learns = (p: Player) => [d.first, d.second].every(id => moveFitsPosition(moveById(id)!, p.position))
  return w.clubs[w.clubId].squadIds.map(id => w.players[id])
    .filter(p => p && p.clubId === w.clubId && younger(p) && !taught.has(p.id) && learns(p))
    .filter(p => !moveLevelOf(p, d.first) || !moveLevelOf(p, d.second))
}

function validHistory(d: Signature) {
  if (d.uses < d.successes || d.successes < d.goals || d.recent.length !== Math.min(d.uses, 20)) return false
  if (!!d.debut !== !!d.uses || !!d.breakthrough?.success !== !!d.successes) return false
  if (d.breakthrough && !d.breakthrough.success) return false
  if (d.students.length && !d.breakthrough) return false
  return new Set(d.students.map(p => p.id)).size === d.students.length &&
    new Set(d.students.map(p => p.season)).size === d.students.length
}

export function validSignature(w: WorldState) {
  if (!w.office?.signature) return false
  const d = w.office.signature.design
  if (!d) return true
  const p = w.players[w.playerId]
  if (!p || d.first === d.second || !validHistory(d)) return false
  const held = signatureMoves(p).map(m => m.id)
  const date = (s: typeof d) => s.season * 38 + s.week
  const now = w.season * 38 + w.week
  const all = [d, d.debut, d.breakthrough, ...d.students, ...d.recent]
  return held.includes(d.first) && held.includes(d.second) &&
    all.every(s => !s || (s.season * 38 + s.week >= date(d) && s.season * 38 + s.week <= now))
}

export function signatureStage(p: Player, d: Signature) {
  if (overall(p) < 85 || d.successes < 12) return 0
  return d.successes >= 40 && d.students.length ? 2 : 1
}
