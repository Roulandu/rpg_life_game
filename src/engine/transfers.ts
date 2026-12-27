import { familyRelocation } from './familyLife'
import { leaveCaptaincy } from './captaincy'
import { syncPartners } from './partnership'
import { renewalBlocked, initialShirts, computeClubStrength, offerDeadline, offerId, overall, windowEnd } from '../domain'
import type { CareerAction, Club, WorldState } from '../domain'
import { createRng } from '../lib'
import { recordDeal, recordRenewal, recordReturn, type Proposal } from './transferLog'
import { closeLoan, restoreHome } from './loans'
import { contractTerms, transferPrice } from './contractTerms'
import { affordable, recruitment } from './recruitment'
import { changeContacts } from './clubContacts'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'
import { advised, agentRates, signingPayment } from './agentAdvice'

function freeWindow(w: WorldState) {
  return w.week > w.totalWeeks - 4 && w.players[w.playerId].contract.endSeason === w.season
}

function transferKind(free: boolean, loan: boolean) {
  return free ? 'free' : loan ? 'loan' : 'transfer'
}

function terms(w: WorldState, club: Club, index: number, nextRound = false) {
  const p = w.players[w.playerId]
  const free = freeWindow(w)
  const loan = !free && index === 1
  const kind = transferKind(free, loan)
  const base = [w.season, windowEnd(w.week), club.id, kind].join(':')
  const id = offerId(base, w.week)
  const rounds = (w.office?.counter[id] ?? 0) + Number(nextRound)
  const wage = loan ? p.contract.wageWeekly : Math.round(p.contract.wageWeekly * (1.08 + rounds * agentRates(w).raisePercent / 100))
  const permanent = !loan && !free
  const price = transferPrice(p, permanent ? club.budget : 0)
  const promise = overall(p) >= club.strength.overall ? '主力竞争' : '轮换培养'
  return { id, clubId: club.id, wage, loan, ...price, promise, rounds, bonus: loan ? 0 : wage * 3,
    ...contractTerms(loan ? 0 : wage) }
}

function canBid(w: WorldState, club: Club, offer: Offer) {
  return affordable(w, club, offer) && (offer.loan || freeWindow(w) || offer.buyout || offer.fee >= offer.wage)
}

function canRaise(w: WorldState, club: Club, offer: Offer) {
  return !offer.loan && offer.rounds < 2 && canBid(w, club, terms(w, club, 0, true))
}

export function careerOffers(w: WorldState) {
  const end = windowEnd(w.week)
  const office = w.office
  if (!office || w.retired || office.loan || office.precontract) return []
  if (!freeWindow(w) && (!end || office.signed === w.season + ':' + end)) return []
  const ranked = Object.values(w.clubs)
    .filter(club => club.id !== w.clubId && club.budget > 0)
    .map(club => recruitment(w, club))
    .filter(candidate => candidate.interested)
    .sort((a, b) => b.score - a.score || (a.club.id < b.club.id ? -1 : 1))
  const offers = []
  for (const { club, fit } of ranked) {
    const offer = terms(w, club, offers.length)
    if (!canBid(w, club, offer)) continue
    const expiresWeek = offerDeadline(w.week) || w.totalWeeks
    offers.push(advised(w, { ...offer, fit, expiresWeek, canNegotiate: canRaise(w, club, offer) }))
    if (offers.length === 3) break
  }
  return offers.filter(offer => !office.refused.includes(offer.id))
}

function relocate(w: WorldState, clubId: string): void {
  const p = w.players[w.playerId]
  const old = w.clubs[w.clubId]
  const club = w.clubs[clubId]
  old.squadIds = old.squadIds.filter(id => id !== p.id)
  club.squadIds.push(p.id)
  w.clubId = p.clubId = club.id
  p.seasonStats.clubId = club.id
  old.strength = computeClubStrength(old, w.players)
  club.strength = computeClubStrength(club, w.players)
  delete w.office!.statement
  delete w.office!.press
  familyRelocation(w, old.countryCode, club.countryCode)
  changeContacts(w, old, club)
  syncPartners(w)
  leaveCaptaincy(w)
  w.office!.shirts = initialShirts(club, w.office?.wall)
}

export function returnLoan(w: WorldState, ending = false): string | null {
  const office = w.office
  if (!office?.loan) return null
  const parent = office.loan.parent
  if (w.loanHome) restoreHome(w, parent, ending)
  recordReturn(w, parent)
  relocate(w, parent)
  return closeLoan(w, ending)
}

type Offer = ReturnType<typeof terms>

export function sign(w: WorldState, offer: Offer, arrival = false): string {
  const old = w.clubs[w.clubId]
  const next = w.clubs[offer.clubId]
  const office = w.office!
  const p = w.players[w.playerId]
  office.signed = w.season + ':' + windowEnd(w.week)
  office.promise = offer.promise
  office.playingTime = { clubId: next.id, games: 0, minutes: 0 }
  if (offer.loan) {
    office.loan = { parent: old.id, until: w.season, days: 0, parentPaid: 0, hostPaid: 0 }
  } else {
    old.budget += offer.fee
    next.budget -= offer.fee
    p.contract = { clubId: next.id, wageWeekly: offer.wage, startSeason: w.season,
      endSeason: w.season + 2, signingBonus: offer.bonus, releaseClause: offer.releaseClause, appearanceBonus: offer.appearanceBonus }
    const { commission, net } = signingPayment(offer.bonus)
    settleCash(w.finance, net)
    pushFinanceLedger(w, 'transfer', offer.bonus, '签字费')
    pushFinanceLedger(w, 'expense', -commission, '经纪人佣金', 'commission')
    w.finance.weeklyWage = offer.wage
  }
  recordDeal(w, offer, arrival ? '免签报到' : offer.loan ? '租借' : '签约')
  relocate(w, next.id)
  return (offer.loan ? '租借加盟' : '转会至') + next.nameZh
}

function renew(w: WorldState): string | null {
  const p = w.players[w.playerId]
  if (renewalBlocked(w)) return null
  if (w.office?.loan || w.office?.precontract || p.contract.endSeason > w.season) return null
  p.contract.endSeason += 2
  p.contract.wageWeekly = Math.round(p.contract.wageWeekly * 1.12)
  w.finance.weeklyWage = p.contract.wageWeekly
  recordRenewal(w)
  return '续约两年，周薪上涨 12%'
}

export function transferAction(w: WorldState, action: CareerAction): string | null {
  const office = w.office!
  if (action.type === 'renew') return renew(w)
  if (action.type === 'recall') return windowEnd(w.week) ? returnLoan(w) : null
  if (!('id' in action)) return null
  const offer = careerOffers(w).find(o => o.id === action.id)
  if (!offer) return null
  if (action.type === 'accept') return acceptTerms(w, offer)
  if (action.type === 'decline') {
    office.refused.push(offer.id)
    recordDeal(w, offer, '拒绝')
    return '已拒绝报价'
  }
  return action.type === 'negotiate' ? negotiate(w, offer, careerOffers) : null
}

export function negotiate(
  w: WorldState, offer: Proposal & { rounds: number; canNegotiate: boolean },
  current: (w: WorldState) => Proposal[],
): string | null {
  if (!offer.canNegotiate) return null
  const office = w.office!
  const risk = agentRates(w).withdrawal / 100
  if (offer.rounds && createRng(w.seed, 'counter', offer.id).chance(risk)) {
    office.refused.push(offer.id)
    recordDeal(w, offer, '撤回')
    return '第二轮谈判破裂，对方撤回报价'
  }
  office.counter[offer.id] = offer.rounds + 1
  const raised = current(w).find(bid => bid.id === offer.id)
  if (raised) recordDeal(w, raised, '加薪', offer.wage)
  return '对方提高了周薪报价'
}

function acceptTerms(w: WorldState, offer: Offer): string {
  if (!freeWindow(w)) return sign(w, offer)
  const { clubId, wage, promise } = offer
  recordDeal(w, offer, '预签')
  w.office!.precontract = { clubId, wage, promise }
  return '已预签，下赛季免签加盟' + w.clubs[clubId].nameZh
}

/** 必须先写入原队履历、切换赛季，再结算签字费。 */
export function joinOnExpiry(w: WorldState): void {
  const deal = w.office?.precontract
  if (!deal) return
  delete w.office!.precontract
  const prior = w.office!.transfers?.find(t => t.kind === '预签' && t.toId === deal.clubId && t.season === w.season - 1)
  const id = prior?.thread ?? 'free:' + w.season
  if (w.retired) return recordDeal(w, { ...deal, id, fee: 0, bonus: 0 }, '取消预签')
  const title = sign(w, {
    ...deal, ...contractTerms(deal.wage), buyout: false, id,
    loan: false, rounds: 0, fee: 0, bonus: deal.wage * 3,
  }, true)
  w.news.unshift({ id: 'arrival:' + w.season, season: w.season, week: 1, day: 1,
    title, body: '合同期满，免签报到。签字费和佣金已计入新赛季账本。', kind: 'club' })
}
