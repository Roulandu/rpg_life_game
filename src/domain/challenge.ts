import { z } from 'zod'
import type { CareerCreateOptions, WorldState } from './types'

const ids = ['contract', 'comeback', 'rescue', 'bench', 'nation', 'money', 'keeper', 'dance'] as const
export type ChallengeId = typeof ids[number]

export const challenges = {
  contract: ['最后一张合同', '31 岁，合同进入最后一年。90 天内正式转会，或出场 3 次后到职业中心续约。'],
  comeback: ['天才陨落', '膝伤休养 42 天。两季内，在任一赛季首发 15 次，重新成为主力。'],
  rescue: ['拯救母队', '从沃特福德大道最后 10 轮接手。留在母队并在本赛季保级。'],
  bench: ['豪门饮水机', '加盟伦敦雄鹰。留队并在第一赛季获得 10 次首发。'],
  nation: ['小国之光', '以 21 岁中国球员起步。亲自踢首届世界大赛资格赛，随成年队进入八强。'],
  money: ['金钱与梦想', '一个赛季内，现金扣除欠款后比开局增加 £18,000，或首发 12 次。'],
  keeper: ['最后的防线', '改踢门将。主力伤停 56 天，在他回归前留队并完成 5 次首发。'],
  dance: ['最后一舞', '35 岁的老将。退役前拿到一项联赛、杯赛或世界大赛冠军。'],
} as const

export function challengeOptions(o: CareerCreateOptions): CareerCreateOptions {
  switch (o.challenge) {
    case 'rescue': return { ...o, clubId: 'club:ENG:1:20' }
    case 'bench': return { ...o, clubId: 'club:ENG:1:01' }
    case 'keeper': return { ...o, position: 'GK' }
    case 'nation': return { ...o, age: 21, nationality: '中国' }
    case 'dance': case 'contract': return { ...o, age: 21 }
    default: return o
  }
}

const current = z.object({
  id: z.enum(ids), status: z.enum(['active', 'won', 'lost']), season: z.number().int().positive(),
  club: z.string().regex(/^club:[A-Z]{3}:[12]:\d{2}$/), initialCash: z.number().int().nonnegative(),
  progress: z.string().min(1).max(180), finished: z.number().int().positive().optional(),
}).strict().refine(c => (c.status === 'active') === (c.finished === undefined))
export type Challenge = z.infer<typeof current>
export const challengeSchema = z.object({ current: current.optional() }).strict()

export function validChallenge(w: WorldState) {
  const data = w.office?.challenges
  if (!data) return false
  const c = data.current
  if (!c) return true
  if (c.season > w.season || (c.finished && (c.finished < c.season || c.finished > w.season))) return false
  return c.status !== 'active' || !w.retired
}

export function renewalBlocked(w: WorldState) {
  const c = w.office?.challenges?.current
  return c?.id === 'contract' && c.status === 'active' && w.players[w.playerId].seasonStats.appearances < 3
}
