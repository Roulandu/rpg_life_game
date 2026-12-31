import { specialKick } from './strikeStyle'
import { groundExit } from './clearance'
import { z } from 'zod'
import type { KeyMoment, KeyMomentOption } from './matchTypes'
import { manualChoice, parseTouch } from './duel'

const id = z.string().min(1).max(200)
const route = z.enum(['link', 'solo', 'safe'])
const mode = z.enum(['manual', 'assist', 'auto'])
const reaction = z.enum(['press', 'return', 'retry', 'break', 'recover', 'bench', 'regular'])
const memory = z.object({
  match: id, season: z.number().int().positive(), club: id, minute: z.number().int().min(0).max(90),
  line: z.string().max(600), response: z.string().max(600), reaction,
  kept: z.boolean().optional(), success: z.boolean().optional(), actor: id.optional(),
  input: id.optional(), next: route.optional(), rotation: z.boolean().optional(),
}).strict()
export const pitchSchema = z.object({
  mode, route: route.optional(), partner: id.optional(), club: id.optional(),
  tier: z.enum(['elite', 'promotion', 'town']).optional(),
  trial: z.object({ path: z.array(id).min(1).max(4), line: id, success: z.boolean(), scored: z.boolean() }).strict(),
  memories: z.array(memory).max(120),
}).partial({ trial: true }).strict().refine(p => !p.route || !!p.trial && !!p.club)
export type PitchStory = z.infer<typeof pitchSchema>
export type MatchMemory = z.infer<typeof memory>
export type Route = z.infer<typeof route>
export type ControlMode = z.infer<typeof mode>

export const plans = {
  link: ['相信队友', '贴地送进队友的跑动路线', '约定 · 斜线接应'],
  solo: ['我来破局', '吸引逼抢，假动作切向空当', '约定 · 虚晃变向'],
  safe: ['按教练安排', '先守住球权，打安全球', '约定 · 稳住节奏'],
} as const

function isLob(m:KeyMoment,o:KeyMomentOption) {
  return m.id.includes(':rushline:') && ['chip','chipKeeper'].includes(o.id)
}

function shootingTechnique(m:KeyMoment,o:KeyMomentOption) {
  return m.id.includes(':craft:')?specialKick(o)??'shoot':'shoot'
}

function isJockey(m:KeyMoment,o:KeyMomentOption) {
  return m.id.includes(':track:') && ['contain','shoulder'].includes(o.id)
}

export function strikeFamily(m: KeyMoment, o: KeyMomentOption) {
  if (isJockey(m,o)) return 'jockey'
  if (groundExit(m)) return o.id.split('@')[0]
  if (isLob(m,o)) return 'lob'
  if (o.id === 'panenka' && m.id.startsWith('km:read:')) return 'panenka'
  if (o.goalOnSuccess) return shootingTechnique(m,o)
  if (o.assistOnSuccess || m.kind === 'freeKick') return 'combine'
  if (['save', 'duel', 'clearance', 'headerDuel'].includes(m.kind)) return 'block'
  return 'dribble'
}

export function aimedOption(m: KeyMoment, id: string) {
  const o = m.options.find(item => item.id === id.split('@')[0])
  if (!o || !m.duel || !parseTouch(id) || /^(duo|relay):/.test(id)) return
  const key = 'kick:1:' + strikeFamily(m, o)
  const shot = manualChoice(m, { ...o, id: key }, key + '@' + id.split('@')[1], false)
  if (!shot) return
  const aim = parseTouch(id)!
  const wide = o.goalOnSuccess && (aim.x < 36 || aim.x > 64 || aim.y < 8 || aim.y > 25)
  return { ...shot, id, successChance: wide ? 0 : shot.successChance }
}

export function followsPlan(m:KeyMoment,optionId:string) {
  const key=optionId.split('@')[0].split(':')[2]
  if(m.plan==='link' && ['split','combine'].includes(key)) return true
  if(m.plan==='solo' && m.id.includes(':tempo:') && ['dribble','masterRun'].includes(key)) return true
  return !!m.plan && m.plan===key
}
