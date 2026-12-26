import { cupWinner } from './domesticCup'
import { computeLeagueTable, leagueRules, promotionPlaces } from '../domain'
import type { CupTeam, League, WorldState } from '../domain'
import { aggregate, participant, resolveTie } from './continental'

function semiFinal(w: WorldState, higher: CupTeam, lower: CupTeam) {
  const first = aggregate(w, lower, higher, false)
  const second = aggregate(w, higher, lower, false)
  return resolveTie(w, {
    week: w.week, home: higher.id, away: lower.id,
    a: first.b + second.a, b: first.a + second.b,
    legs: [[first.a, first.b], [second.a, second.b]],
  }, 'playoff')
}

/** 常规赛后单独结算附加赛，评估与换季读同一组胜者。 */
function promotedClubs(w: WorldState, league: League): string[] {
  const ids = computeLeagueTable(w, league.id).map(r => r.clubId)
  const { direct, contenders } = promotionPlaces(w, league)
  const record = w.international
  if (!record || !contenders) {
    if (record) delete record.playoffs
    return ids.slice(0, direct)
  }
  const [a, b, c, d] = ids.slice(direct, direct + contenders).map(id => participant(w, id))
  const left = semiFinal(w, a, d)
  const right = semiFinal(w, b, c)
  const final = aggregate(w, participant(w, left.winner!), participant(w, right.winner!), true, true)
  record.playoffs = [left, right, final]
  return [...ids.slice(0, direct), final.winner!]
}

export function promotionResult(w: WorldState) {
  const top = Object.values(w.leagues).find(l => l.tier === 1)
  const lower = Object.values(w.leagues).find(l => l.tier === 2)
  if (!top || !lower || !top.relegationSlots || top.relegationSlots !== lower.promotionSlots) return null
  const table = computeLeagueTable(w, top.id).map(r => r.clubId)
  const promoted = promotedClubs(w, lower)
  if (w.international) {
    const qualified = table.slice(0, leagueRules(top.countryCode).continental)
    const winner = w.clubs[w.clubId] ? cupWinner(w) : undefined
    if (winner && w.clubs[winner] && !qualified.includes(winner)) qualified.push(winner)
    w.international.qualified = qualified
  }
  return { top, lower, relegated: table.slice(-top.relegationSlots), promoted }
}

export function applyPromotion(w: WorldState, result: ReturnType<typeof promotionResult>): void {
  if (!result) return
  const { top, lower, promoted, relegated } = result
  const { movement } = leagueRules(top.countryCode)
  top.relegationSlots = movement
  lower.promotionSlots = movement
  top.clubIds = top.clubIds.filter(id => !relegated.includes(id)).concat(promoted).sort()
  lower.clubIds = lower.clubIds.filter(id => !promoted.includes(id)).concat(relegated).sort()
  for (const league of [top, lower]) {
    for (const id of league.clubIds) {
      w.clubs[id].tier = league.tier
      w.clubs[id].leagueId = league.id
    }
  }
}
