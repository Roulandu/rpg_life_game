import { z } from 'zod'
import catalog from '../../data/countries/competitionRules.json'
import type { League, WorldState } from './types'

const rule = z.object({
  movement: z.number().int().min(2).max(3),
  playoff: z.boolean(),
  continental: z.number().int().min(2).max(4),
})
const rules = z.record(z.string(), rule).parse(catalog)

export function leagueRules(code: string): Readonly<z.infer<typeof rule>> {
  if (!Object.hasOwn(rules, code)) throw new Error('缺少联赛规则 ' + code)
  return rules[code]
}

/** 赛季内名额以存档为准，旧档尚未启用国际赛事时保留直接升级。 */
export function promotionPlaces(w: WorldState, league: League) {
  const n = league.promotionSlots
  const enabled = w.international && w.season >= w.international.start
  const playoff = enabled && leagueRules(league.countryCode).playoff && n > 0 && league.clubIds.length >= n + 3
  return playoff ? { direct: n - 1, contenders: 4 } : { direct: n, contenders: 0 }
}