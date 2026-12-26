import { z } from 'zod'
import type { Relationship, WorldState } from './types'

const fact = z.object({
  season: z.number().int().positive(), week: z.number().int().min(1).max(38), day: z.number().int().min(1).max(7),
  weight: z.number().int().min(1).max(3), text: z.string().min(1).max(120), reply: z.string().max(120).optional(),
  kind: z.enum(['约定', '赴约', '失约', '对话', '采访', '更衣室', '分别']),
})
export type MemoryFact = z.infer<typeof fact>

export const contactSchema = z.object({
  name: z.string(), entries: z.array(z.string()).max(6), due: z.number().int().nonnegative().optional(),
  facts: z.array(fact).max(12).optional(), digests: z.array(z.string().max(180)).max(6).optional(),
  legacy: z.array(z.string()).max(6).optional(),
})

export function contactKey(person: Pick<Relationship, 'id' | 'role' | 'name'>, clubId: string) {
  if (person.role === 'coach') return [person.id, clubId, person.name].join(':')
  return person.id
}

export function contactTitle(w: WorldState, person: Relationship): string {
  if (person.role !== 'teammate') {
    return { agent: '经纪人', coach: '主教练', family: '家人', legend: '名宿导师', fan: '球迷', media: '媒体' }[person.role]
  }
  const mate = w.players[person.id.slice('rel:teammate:'.length)]
  if (!mate || mate.clubId !== w.clubId) return '昔日队友'
  if (mate.position === w.players[w.playerId].position) return '同位置竞争对手'
  return '队友'
}

export function validContact(r: Relationship) {
  return [r.trust, r.tension].every(n => Number.isFinite(n) && n >= 0 && n <= 100)
    && ['agent', 'coach', 'family', 'legend', 'fan', 'media', 'teammate'].includes(r.role)
    && r.id.startsWith('rel:' + r.role + ':') && Boolean(r.name && r.nameZh)
}

export function validPeople(w: WorldState) {
  if (!w.office?.memoryClock) return false
  const active = Object.entries(w.relationships)
  const former = Object.values(w.international?.former ?? {}).flat()
  return active.every(([id, r]) => id === r.id && validContact(r)) && former.every(validContact)
}