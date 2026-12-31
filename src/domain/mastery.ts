import { signatureStage } from './signature'
import { z } from 'zod'
import { moveById, moveFitsPosition } from './moveQueries'
import { RARITY_ORDER, type MoveFamily } from './moves'
import type { Archetype, Player, WorldState } from './types'

const core = z.enum(['speedster', 'technician', 'engine', 'finisher', 'wall'])
const count = z.number().int().nonnegative()
const last = z.object({
  fixture: z.string().min(1), exp: count, role: z.string().max(30), bonus: z.number().min(0).max(0.6),
  changes: z.array(z.string().max(120)).max(64), starred: z.boolean(),
  before: z.number().min(0).max(100), after: z.number().min(0).max(100),
}).strict()

export const growthSchema = z.object({ core, stars: count.max(3), last: last.optional() }).strict()
export const styleSchema = z.object({
  core, evolved: z.boolean(), rank: count.max(6), move: z.string().optional(),
  signature: z.string().min(2).max(12).optional(),
}).strict().refine(s => s.move ? !!moveById(s.move) && s.rank > 0 : s.rank === 0)
export type Style = z.infer<typeof styleSchema>

const focus = { speedster: 'burst', technician: 'vision', engine: 'burst', finisher: 'ice', wall: 'shield' }
const families: Record<MoveFamily, string> = {
  shooting: 'ice', setpiece: 'ice', aerial: 'ice', passing: 'vision', tempo: 'vision',
  dribbling: 'burst', defending: 'shield', goalkeeping: 'shield',
}

export function styleFamily(style: Style) {
  const move = style.move && moveById(style.move)
  return move ? families[move.family] : focus[style.core]
}

export function masteryBonus(style: Style | undefined, family: string) {
  if (!style) return 0
  const coreBonus = focus[style.core] === family ? 2 : 0
  const moveBonus = styleFamily(style) === family ? Math.ceil(style.rank / 2) : 0
  return coreBonus + moveBonus + Number(style.evolved)
}

function learned(p: Player) {
  return (p.moves ?? []).flatMap(held => {
    const move = moveById(held.moveId)
    if (!move || !held.level || !moveFitsPosition(move, p.position)) return []
    return [{ move: move.id, rank: RARITY_ORDER.indexOf(move.rarity) + held.level }]
  })
}

export function playStyle(w: WorldState): Style | undefined {
  const growth = w.office?.growth
  if (!growth) return
  const moves = learned(w.players[w.playerId]).sort((a, b) => b.rank - a.rank)
  const design = w.office?.signature?.design
  const selected = moves.find(m => m.move === w.weekPlan.specialization) ?? moves[0]
  const style: Style = { core: growth.core, evolved: growth.stars >= 3, rank: selected?.rank ?? 0 }
  if (selected) style.move = selected.move
  if (design && moves.some(m => m.move === design.first) && moves.some(m => m.move === design.second)) {
    style.signature = design.name
    style.rank = Math.min(6, style.rank + signatureStage(w.players[w.playerId], design))
  }
  return style
}

export function newGrowth(core: Archetype = 'technician') {
  return { core, stars: 0 }
}
