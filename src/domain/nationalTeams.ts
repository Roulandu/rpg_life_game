import { z } from 'zod'
import pack from '../../data/countries/nationalTeams.json'

export const tiers = ['U17', 'U19', 'U21', '成年队'] as const
export const nationalRules = pack.tiers
export function nationalTierFor(age: number) {
  return tiers.find(tier => age <= nationalRules[tier].max) ?? '成年队'
}

export const nationalPositions = [
  'GK', 'GK', 'RB', 'LB', 'CB', 'CB', 'CB', 'DM', 'CM', 'CM', 'AM', 'AM', 'LW', 'RW', 'ST', 'ST', 'DM', 'CB',
  'GK', 'CB', 'CM', 'LW', 'ST',
] as const

const rating = z.number().min(10).max(96)
const text = z.string().min(1).max(100)
const candidate = z.object({
  id: text, sourceId: text.optional(), name: text, nameZh: text, age: z.number().int(),
  position: z.enum(['GK', 'CB', 'RB', 'LB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST']),
  attributes: z.object({
    pace: rating, shooting: rating, passing: rating, dribbling: rating, defending: rating,
    physical: rating, mental: rating, technique: rating, stamina: rating, goalkeeping: rating,
  }),
})

export const nationalPoolSchema = z.object({
  season: z.number().int().positive(), country: text, tier: z.enum(tiers),
  players: z.array(candidate).length(23),
}).refine(pool => {
  const rule = nationalRules[pool.tier]
  const prefix = ['guest', 'national', pool.country, pool.season, pool.tier, ''].join(':')
  return pool.players.every((p, i) => p.age >= rule.min && p.age <= rule.max &&
    p.id === prefix + i && p.position === nationalPositions[i])
})

export type NationalCandidate = z.infer<typeof candidate>