import { z } from 'zod'
import { createRng } from '../lib'
import type { Player, WorldState } from './types'

const profiles = [
  { title: '技术派', attr: 'technique', focus: 'technical', role: '控球核心', idea: '在小空间护住球，等队友接应' },
  { title: '组织派', attr: 'passing', focus: 'technical', role: '出球枢纽', idea: '提前观察，下脚把球传到队友身前' },
  { title: '压迫派', attr: 'stamina', focus: 'physical', role: '反抢先锋', idea: '丢球后立刻封住第一条出球路线' },
  { title: '反击派', attr: 'pace', focus: 'physical', role: '纵深突击手', idea: '夺回球权后抢先启动，冲击身后' },
  { title: '防守派', attr: 'defending', focus: 'tactical', role: '协防支点', idea: '保护内线，及时填补队友身后的空当' },
  { title: '纪律派', attr: 'mental', focus: 'tactical', role: '场上指挥', idea: '保持阵型，提醒队友及时换位' },
] as const

const text = z.string().min(1).max(150)
const plan = z.object({ id: text, club: text, lessons: z.number().int().min(0).max(6), last: text.optional() }).strict()
const change = z.object({
  club: text, season: z.number().int().positive(), week: z.union([z.literal(12), z.literal(24), z.literal(38)]),
  before: text, after: text, previous: text, id: text, reason: z.enum(['战绩低迷', '任期届满']),
}).strict()
export const coachingSchema = z.object({ plans: z.array(plan), changes: z.array(change) }).strict()
  .refine(c => [c.plans, c.changes].every(rows => new Set(rows.map(r => r.id)).size === rows.length))

export function managerId(club: string, id: string) {
  const prefix = 'coach:' + club
  return id === prefix || (id.startsWith(prefix + ':') && /^\d{4}:(12|24|38):[0-5]$/.test(id.slice(prefix.length + 1)))
}

export function coachProfile(seed: number, id: string) {
  const n = id.split(':').length === 8 ? Number(id.split(':').at(-1)) : createRng(seed, 'philosophy', id).int(0, 5)
  return profiles[n] ?? profiles[0]
}

export function coachPreference(p: Player, profile: typeof profiles[number]) {
  return Math.max(-2, Math.min(2, Math.round((p.attributes[profile.attr] - 60) / 10)))
}

export function coachPlan(w: WorldState) {
  return w.office?.coaching?.plans.find(p => p.id === w.clubs[w.clubId].coach.id)
}

export function coachScore(w: WorldState) {
  const coach = w.clubs[w.clubId].coach
  const preference = coachPreference(w.players[w.playerId], coachProfile(w.seed, coach.id))
  return preference + (coachPlan(w)?.lessons === 6 ? 2 : 0)
}

function coachRegistry(w: WorldState) {
  const clubs = new Map<string, string>()
  for (const team of Object.values(w.clubs)) {
    if (team.leagueId !== 'guest') clubs.set(team.id, team.coach.id)
  }
  for (const team of Object.values(w.loanHome?.clubs ?? {})) clubs.set(team.id, team.coach.id)
  for (const archive of Object.values(w.departed ?? {})) {
    for (const [id, team] of Object.entries(archive.clubs)) clubs.set(id, team.coach.id)
  }
  return clubs
}

export function validCoaching(w: WorldState) {
  const c = w.office?.coaching
  if (!c) return false
  const current = coachRegistry(w)
  const known = new Set<string>()
  for (const [club] of current) known.add('coach:' + club)
  for (const r of c.changes) {
    if (!managerId(r.club, r.id) || !r.id.startsWith(['coach', r.club, r.season, r.week, ''].join(':'))) return false
    if (r.season > w.season || current.get(r.club) !== r.id || r.id === r.previous) return false
    current.set(r.club, r.previous)
    known.add(r.id)
  }
  for (const [club, id] of current) if (id !== 'coach:' + club) return false
  return c.plans.every(p => known.has(p.id) && managerId(p.club, p.id))
}
