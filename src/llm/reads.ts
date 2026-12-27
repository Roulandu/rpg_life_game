// 只读查询工具的参数校验与执行：只读当前任务的快照，绝不写世界。
import { displayName } from '../domain'
import type { MatchReport, WorldState } from '../domain'
import { z } from 'zod'
import { sanitizeText } from './schema'

export const MAX_READ_QUERIES = 2

const PERSON_ROLES = ['coach', 'agent', 'teammate', 'family', 'media'] as const

const READ_ARGS = {
  read_person: z.object({ role: z.enum(PERSON_ROLES) }).strict(),
  read_match: z.object({ detail: z.enum(['player', 'team']) }).strict(),
}

export interface ReadContext {
  world: WorldState
  match: MatchReport | null
}

export type ReadArgsCheck =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; reason: string }

export function validateReadArgs(name: string, args: unknown): ReadArgsCheck {
  const schema = READ_ARGS[name as keyof typeof READ_ARGS]
  if (!schema) return { ok: false, reason: `未知的查询工具：${name}` }
  const parsed = schema.safeParse(args)
  if (!parsed.success) {
    return {
      ok: false,
      reason: `查询参数不合法：${parsed.error.issues[0]?.message ?? '字段或取值超出允许范围'}`,
    }
  }
  return { ok: true, value: parsed.data as Record<string, unknown> }
}

export function runReadQuery(name: string, args: Record<string, unknown>, ctx: ReadContext): Record<string, unknown> {
  if (name === 'read_person') return readPerson(String(args.role), ctx.world)
  if (name === 'read_match') return readMatch(String(args.detail), ctx)
  return { available: false }
}

function readPerson(role: string, world: WorldState): Record<string, unknown> {
  const person = Object.values(world.relationships)
    .filter(relationship => relationship.role === role)
    .sort((a, b) => b.trust - a.trust)[0]
  if (!person) return { available: false }
  return {
    available: true,
    role: person.role,
    name: sanitizeText(displayName(person), 24),
    trust: Math.round(person.trust),
    tension: Math.round(person.tension),
    summary: sanitizeText(person.summary, 80),
    lastInteractionWeek: person.lastInteractionWeek ?? null,
  }
}

function finalMatch(ctx: ReadContext): MatchReport | null {
  const match = ctx.match ?? ctx.world.lastMatch
  return match && match.status === 'final' ? match : null
}

function readMatch(detail: string, ctx: ReadContext): Record<string, unknown> {
  const match = finalMatch(ctx)
  if (!match) return { available: false }
  if (detail === 'player') {
    return {
      available: true,
      scope: 'player',
      played: match.userPlayed,
      started: match.userStarted,
      minutes: match.userMinutes,
      goals: match.userGoals,
      assists: match.userAssists,
      rating: match.userRating,
      position: match.userPosition,
    }
  }
  return {
    available: true,
    scope: 'team',
    home: match.homeName,
    away: match.awayName,
    homeGoals: match.homeGoals,
    awayGoals: match.awayGoals,
    motm: sanitizeText(match.motmName, 24),
    motmRating: match.motmRating,
    attendance: match.attendance,
  }
}
