import { clamp, overall } from '../domain'
import type { WorldState } from '../domain'
import { createRng } from '../lib'
import { getRelationshipByRole } from './relationships'

type Proposal = {
  bonus: number
  loan: boolean
  rounds: number
  canNegotiate: boolean
  fit: { strongest: number; need: string }
}

export function agentRates(w: WorldState) {
  const contact = getRelationshipByRole(w, 'agent')
  const skill = contact ? createRng(w.seed, 'agent-skill', contact.id).int(40, 95) : 50
  const trust = contact?.trust ?? 50
  const tension = contact?.tension ?? 0
  const raisePercent = 4 + Math.floor((skill - 40) / 15)
  const withdrawal = Math.round(clamp(90 - skill * 0.2 - trust * 0.6 + tension * 0.15, 10, 80))
  return { name: contact?.nameZh ?? '经纪团队', skill, raisePercent, withdrawal }
}

export function signingPayment(bonus: number) {
  const commission = Math.round(bonus * 0.05)
  return { commission, net: bonus - commission }
}

function recommendation(offer: Proposal, risk: number, ability: number) {
  if (offer.loan) return '租借不收签字佣金，先看出场承诺。'
  if (offer.rounds >= 2) return '两轮已谈完，决定是否接受最终条件。'
  if (!offer.canNegotiate) return '加薪空间不足，按现价决定。'
  if (risk >= 50) return '撤回风险较高，建议保留现价。'
  if (risk > 0) return '可再争取一次加薪，仍有撤回风险。'
  if (offer.fit.strongest > ability + 5) return '同位置竞争激烈，先比较轮换机会。'
  return offer.fit.need === '急需补强' ? '球队急需补强，可以先谈加薪。' : '首轮没有撤回风险，可先争取加薪。'
}

export function advised<T extends Proposal>(w: WorldState, offer: T) {
  const { name, skill, raisePercent, withdrawal } = agentRates(w)
  const risk = offer.canNegotiate && offer.rounds === 1 ? withdrawal : 0
  const tip = recommendation(offer, risk, overall(w.players[w.playerId]))
  const agent = { name, skill, raisePercent, risk, tip, ...signingPayment(offer.bonus) }
  return { ...offer, agent }
}