import type { Player, WorldState } from '../domain'
import { pushFinanceLedger } from './financeDaily'
import { settleCash } from './cash'

export function contractTerms(wage: number) {
  return { appearanceBonus: Math.round(wage * 0.1), releaseClause: wage * 120 }
}

export function transferPrice(p: Player, limit: number) {
  const fee = Math.min(limit, Math.round(p.value * 0.7))
  const clause = p.contract.releaseClause
  if (clause && clause > 0 && fee >= clause) return { fee: clause, buyout: true }
  return { fee, buyout: false }
}

export function payAppearance(w: WorldState) {
  const contract = w.players[w.playerId].contract
  const amount = contract.appearanceBonus
  if (!amount || contract.clubId !== w.clubId || contract.endSeason < w.season) return
  settleCash(w.finance, amount)
  pushFinanceLedger(w, 'bonus', amount, '合同联赛出场奖')
}