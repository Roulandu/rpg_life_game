import { computeLeagueTable } from '../domain'
import type { League, WorldState } from '../domain'
import { aggregate, participant } from './continental'

/** 常规赛后单独结算附加赛，评估与换季读同一组胜者。 */
function promotedClubs(w: WorldState, league: League): string[] {
  const ids = computeLeagueTable(w, league.id).map(r => r.clubId)
  const n = league.promotionSlots
  const record = w.international
  if (!record || w.season < record.start || !n || ids.length < n + 3) return ids.slice(0, n)
  const [a, b, c, d] = ids.slice(n - 1, n + 3).map(id => participant(w, id))
  const left = aggregate(w, a, d, true)
  const right = aggregate(w, b, c, true)
  const final = aggregate(w, participant(w, left.winner!), participant(w, right.winner!), true)
  record.playoffs = [left, right, final]
  return [...ids.slice(0, n - 1), final.winner!]
}

export function promotionResult(w: WorldState) {
  const top = Object.values(w.leagues).find(l => l.tier === 1)
  const lower = Object.values(w.leagues).find(l => l.tier === 2)
  if (!top || !lower || !top.relegationSlots || top.relegationSlots !== lower.promotionSlots) return null
  const table = computeLeagueTable(w, top.id).map(r => r.clubId)
  const promoted = promotedClubs(w, lower)
  if (w.international) w.international.qualified = table.slice(0, 4)
  return { top, lower, relegated: table.slice(-top.relegationSlots), promoted }
}

export function applyPromotion(w: WorldState, result: ReturnType<typeof promotionResult>): void {
  if (!result) return
  const { top, lower, promoted, relegated } = result
  top.clubIds = top.clubIds.filter(id => !relegated.includes(id)).concat(promoted).sort()
  lower.clubIds = lower.clubIds.filter(id => !promoted.includes(id)).concat(relegated).sort()
  for (const league of [top, lower]) {
    for (const id of league.clubIds) {
      w.clubs[id].tier = league.tier
      w.clubs[id].leagueId = league.id
    }
  }
}
