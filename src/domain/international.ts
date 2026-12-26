import { z } from 'zod'
import england from '../../data/countries/england.json'
import catalog from '../../data/countries/regions.json'
import pools from '../../data/names/pools.json'

export const nationalPools: Record<string, { first: string[]; last: string[] }> = { ...pools, ...catalog.extraPools }
export const nations = [{ code: 'ENG', nameZh: '英格兰', reputation: 90 }, ...catalog.profiles]
export function nationOf(code: string): string {
  return nations.find(n => n.code === code)?.nameZh ?? '英格兰'
}

export const internationalWeeks = [6, 12, 23, 32]
export const tiers = ['U17', 'U19', 'U21', '成年队'] as const
const count = z.number().int().nonnegative()
const matchSchema = z.object({
  season: count, week: count.min(1).max(38), tier: z.enum(tiers), opponent: z.string().min(1),
  scored: count, conceded: count, goals: count, assists: count, minutes: count.min(1).max(90),
}).refine(m => m.goals + m.assists <= m.scored)
const game = z.object({
  week: count, home: z.string(), away: z.string(), a: count, b: count,
  extra: z.tuple([count, count]).optional(), penalties: z.tuple([count, count]).optional(),
  winner: z.string().optional(), minutes: count.max(90).optional(), goals: count.optional(),
})
const team = z.object({ id: z.string(), name: z.string(), strength: z.number() })
const tournament = z.object({
  season: count, teams: z.array(team).length(16), games: z.array(game).max(55),
  champion: z.string().optional(),
})
export const internationalSchema = z.object({
  pyramid: z.record(z.string(), z.object({
    top: z.array(z.string()).length(20), lower: z.array(z.string()).length(20),
    scores: z.record(z.string(), z.tuple([count, count])), champion: z.string().optional(),
  }).refine(p => new Set([...p.top, ...p.lower]).size === 40)).optional(),
  recent: z.array(z.object({
    title: z.string(), lines: z.array(z.string()).max(12),
  })).max(8).optional(),
  live: z.object({
    fixtureId: z.string(), opponent: team, slot: count.max(54), tier: z.enum(tiers).optional(),
    squad: z.array(z.string()).max(24).optional(), minutes: count.max(90).optional(),
  }).optional(),
  former: z.record(z.string(), z.array(z.object({
    id: z.string(), name: z.string(), nameZh: z.string(), role: z.enum(['coach', 'teammate']),
    trust: z.number(), tension: z.number(), summary: z.string(), lastInteractionWeek: count.optional(),
  }))).optional(),
  qualified: z.array(z.string()).optional(), cup: tournament.optional(), playoffs: z.array(game).optional(),
  start: count, matches: z.array(matchSchema), lastWindow: z.string().optional(),
})
export type International = z.infer<typeof internationalSchema>

export type CupTeam = z.infer<typeof team>
export type CupGame = z.infer<typeof game>
export type ContinentalCup = z.infer<typeof tournament>

export function regionalIdentity(p: typeof catalog.profiles[number], i: number) {
  const tier = i < 20 ? 1 : 2
  const serial = (i % 20 + 1).toString().padStart(2, '0')
  const city = p.cities[i % p.cities.length]
  const suffix = catalog.suffixes[(i + p.reputation) % catalog.suffixes.length]
  const strength = Math.max(38, p.reputation - (tier === 1 ? 0 : 18) - Math.floor((i % 20) * 0.9))
  return { id: ['club', p.code, tier, serial].join(':'), name: city + suffix, strength, city, serial }
}

export function foreignDivision(code: string, tier = 1): CupTeam[] {
  const p = catalog.profiles.find(profile => profile.code === code)
  if (!p) return england.clubs.filter(c => c.tier === tier).map(c => ({
    id: c.id, name: c.nameZh, strength: c.reputation,
  }))
  return Array.from({ length: 20 }, (_, i) => {
    const { id, name, strength } = regionalIdentity(p, i + (tier - 1) * 20)
    return { id, name, strength }
  })
}
