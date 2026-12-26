import { z } from 'zod'
import { careerDay } from './afterHours'
import { findStaffCandidate, type StaffMember } from './staff'
import type { Player, WorldState } from './types'

const weeks = z.number().int().nonnegative()
const staffRecord = z.object({
  id: z.string().min(1), name: z.string().min(1), nameZh: z.string().min(1),
  role: z.enum(['doctor', 'psychologist', 'trainer']), quality: z.number().int().min(40).max(95),
  weeklyCost: z.number().int().positive(), hiredDay: weeks, serviceWeeks: weeks.optional(),
  contractWeeks: weeks.max(12).optional(), approached: z.boolean().optional(), lastSession: weeks.optional(),
}).refine(m => (m.lastSession ?? 0) <= Math.floor((m.serviceWeeks ?? 0) / 8))
const roster = z.array(staffRecord).max(3)
  .refine(rows => new Set(rows.map(x => x.role)).size === rows.length && new Set(rows.map(x => x.id)).size === rows.length)

export function validTeam(w: WorldState) {
  const frozen = w.office?.staffCooldown
  if (!frozen || !roster.safeParse(w.staff).success) return false
  return Object.entries(frozen).every(([id, until]) => findStaffCandidate(id) && until <= careerDay(w) + 14)
}

export function staffWait(w: WorldState, id: string) {
  return Math.max(0, (w.office?.staffCooldown?.[id] ?? 0) - careerDay(w))
}

export function sessionAvailable(m: StaffMember) {
  return Math.floor((m.serviceWeeks ?? 0) / 8) > (m.lastSession ?? 0)
}

export const serviceLabel = { doctor: '康复指导 · 体能 +6', psychologist: '心理疏导 · 士气 +5', trainer: '私教加练 · 获取经验' }

export function supportFor(p: Player) {
  if (!p.isUser && p.contract.wageWeekly >= 500000) return { label: '综合团队', risk: 0.85, days: 0.8 }
  if (!p.isUser && p.contract.wageWeekly >= 150000) return { label: '康复专员', risk: 0.93, days: 0.9 }
  return { label: '俱乐部基础保障', risk: 1, days: 1 }
}