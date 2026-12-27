import { z } from 'zod'
import { positionGroup } from './attributes'
import type { Position, WorldState } from './types'

const position = z.enum(['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'])
const fixture = z.string().min(1).max(180)
const stamp = { season: z.number().int().positive(), week: z.number().int().min(1).max(38) }
const plan = z.object({
  from: position, to: position, points: z.number().int().min(0).max(24), minutes: z.number().int().min(0).max(119),
  requested: z.boolean(), fixture: fixture.optional(), games: z.array(fixture).max(30),
}).strict()
const trial = z.object({
  ...stamp, fixture, club: fixture, position, minutes: z.number().int().min(1).max(90),
  rating: z.number().min(0).max(10).nullable(),
}).strict()
const change = z.object({ ...stamp, from: position, to: position, veteran: z.boolean() }).strict()
export const retrainingSchema = z.object({
  known: z.array(position).max(10), plan: plan.optional(), last: fixture.optional(),
  trials: z.array(trial).max(120), changes: z.array(change).max(120), veteran: position.optional(),
}).strict()
export type Retraining = z.infer<typeof retrainingSchema>

export function positionGoal(from: Position, to: Position) {
  if (from === 'GK' || to === 'GK') return 24
  return positionGroup(from) === positionGroup(to) ? 8 : 12
}

export function positionLocked(w: WorldState) {
  const last = w.office?.retraining?.changes[0]
  return last?.season === w.season && last.week === w.week
}

function trialMinutes(d: Retraining, p: NonNullable<Retraining['plan']>) {
  let minutes = 0
  if (new Set(p.games).size !== p.games.length) return false
  for (const id of p.games) {
    const game = d.trials.find(t => t.fixture === id)
    if (!game || game.position !== p.to) return false
    minutes += game.minutes
  }
  return minutes === p.minutes
}

function validPlan(w: WorldState, d: Retraining, p: NonNullable<Retraining['plan']>) {
  const goal = positionGoal(p.from, p.to)
  if (p.from === p.to || d.known.includes(p.to) || p.points > goal || !trialMinutes(d, p)) return false
  if ((p.requested || p.minutes > 0) && p.points < goal) return false
  if (!p.fixture) return w.players[w.playerId]?.position === p.from
  return p.requested && validLiveTrial(w, p.fixture, p.to)
}

function validLiveTrial(w: WorldState, id: string, to: Position) {
  const match = w.lastMatch
  return match?.status === 'live' && match.fixtureId === id &&
    w.players[w.playerId]?.position === to && w.fixtures[id]?.competitionId.startsWith('league:')
}

export function keeperCommitment(w: WorldState) {
  const c = w.office?.challenges?.current
  return c?.id === 'keeper' && c.status === 'active'
}

function consistentHistory(w: WorldState, d: Retraining) {
  const last = d.changes[0]
  const current = d.plan?.from ?? w.players[w.playerId]?.position
  if (last && last.to !== current) return false
  const seen = new Set<Position>()
  for (const [i, change] of d.changes.entries()) {
    const later = d.changes[i - 1]
    if (later && (later.from !== change.to || later.season * 40 + later.week <= change.season * 40 + change.week)) return false
    seen.add(change.from)
    seen.add(change.to)
  }
  return d.changes.length === 120 || d.known.every(p => seen.has(p))
}

export function validRetraining(w: WorldState) {
  const d = w.office?.retraining
  if (!d || new Set(d.known).size !== d.known.length) return false
  if (d.plan && keeperCommitment(w)) return false
  if (!consistentHistory(w, d)) return false
  if (new Set(d.trials.map(t => t.fixture)).size !== d.trials.length) return false
  if (d.changes.some(c => c.from === c.to || !d.known.includes(c.from) || !d.known.includes(c.to))) return false
  if (d.veteran && !d.known.includes(d.veteran)) return false
  return !d.plan || validPlan(w, d, d.plan)
}
