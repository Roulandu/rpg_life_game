import { z } from 'zod'
import { positionGroup, round1 } from './attributes'
import { nations } from './international'
import type { WorldState } from './types'

const label = z.string().min(1).max(160)
const number = z.number().int().nonnegative().max(999)
const title = z.enum(['联赛冠军', '国内杯冠军', '洲际杯冠军'])
const nominee = z.object({
  id: label, name: label, team: label, club: label, country: label, tier: z.union([z.literal(1), z.literal(2)]),
  position: z.enum(['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST']),
  apps: number.min(12), goals: number, assists: number, rating: z.number().min(0).max(10), conceded: number,
  honors: z.array(title).max(3), background: z.boolean(), score: z.number().finite(),
}).strict()
export type Nominee = z.infer<typeof nominee>
const year = z.object({ season: z.number().int().positive(), ranking: z.array(nominee).length(10) }).strict()
export type GoldenYear = z.infer<typeof year>
export const goldenHistory = z.array(year).max(100)

function contribution(n: Nominee) {
  const defense = Math.max(0, 31 - n.conceded * 0.44) * Math.min(1, n.apps / 30)
  switch (positionGroup(n.position)) {
    case 'GK': return defense + n.assists
    case 'DEF': return defense * 0.8 + n.goals * 1.4 + n.assists
    case 'MID': return n.goals * 0.9 + n.assists * 1.3
    case 'FWD': return n.goals + n.assists * 0.7
  }
}

const bonuses = { 联赛冠军: 5, 国内杯冠军: 4, 洲际杯冠军: 9 }

export function goldenScore(n: Nominee) {
  const honors = n.honors.reduce((total, t) => total + bonuses[t], 0)
  return round1(n.rating * 15 + Math.min(n.apps, 38) * 0.4 + contribution(n) + honors + (n.tier === 1 ? 6 : 0))
}

export function compareNominees(a: Nominee, b: Nominee) {
  return b.score - a.score || b.rating - a.rating || b.apps - a.apps || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

function validRanking(ranking: Nominee[]) {
  const ids = new Set<string>()
  return ranking.every((n, i) => {
    if (ids.has(n.id) || new Set(n.honors).size !== n.honors.length) return false
    if (!nations.some(c => c.code === n.country) || n.score !== goldenScore(n)) return false
    ids.add(n.id)
    return i === 0 || compareNominees(ranking[i - 1], n) < 0
  })
}

export function validGoldenHistory(w: WorldState) {
  const years = w.office?.goldenBalls
  if (!years) return false
  return years.every((y, i) => y.season < (years[i - 1]?.season ?? w.season) && validRanking(y.ranking))
}
