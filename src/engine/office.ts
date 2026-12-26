import { CAR_COST, CAR_UPKEEP, clamp, offerDeadline, windowEnd } from '../domain'
import type { CareerAction, WorldState } from '../domain'
import { manageAsset, maintainAssets } from './personalAssets'
import { paidMarket } from './paidMarket'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'
import { matchInProgress } from './dayContext'
import { debrief, keepAppointment, reviewPromises, statement } from './socialStory'
import { adjustRoleTrust } from './relationships'
import { activity, retain, staffReview } from './life'
import { foreignOffers } from './abroad'
import { negotiate, returnLoan, transferAction } from './transfers'

function asset(w: WorldState, buy: boolean): string | null {
  const o = w.office!
  if (buy ? o.carValue > 0 || w.finance.balance < CAR_COST : !o.carValue) return null
  const amount = buy ? -CAR_COST : o.carValue
  o.carValue = buy ? CAR_COST : 0
  const label = buy ? '购入代步车' : '出售代步车'
  settleCash(w.finance, amount)
  pushFinanceLedger(w, 'purchase', amount, label)
  return label
}

export function sponsorOffer(w: WorldState) {
  const rep = w.players[w.playerId].reputation
  const score = (rep.national + rep.fanbase) / 2
  if (score >= 65) return { name: '国际品牌 · 极昼', weekly: 80000 }
  if (score >= 35) return { name: '全国品牌 · 驰风', weekly: 35000 }
  return { name: '本地品牌 · 球场边', weekly: 9000 }
}

function sponsor(w: WorldState, sign: boolean): string | null {
  const o = w.office!
  if (sign) {
    if (o.sponsor) return null
    const deal = sponsorOffer(w)
    o.sponsor = { ...deal, due: Math.min(w.totalWeeks, w.week + 3), misses: 0, fulfilled: false }
    w.finance.sponsorships.push({ ...deal, endSeason: w.season })
    return '已签约' + deal.name
  }
  const user = w.players[w.playerId]
  if (!o.sponsor || o.sponsor.fulfilled || user.fitness < 15) return null
  user.fitness -= 8
  o.sponsor.fulfilled = true
  return '已完成本期广告拍摄，体能减少 8'
}

function socialize(w: WorldState, action: CareerAction): string | null {
  const o = w.office!
  const key = w.season + ':' + w.week
  if (o.socialWeek === key || !('id' in action)) return null
  const p = w.players[w.playerId]
  if (p.fitness < 10) return null
  const text = conversation(w, action)
  if (!text) return null
  p.fitness -= 3
  o.socialWeek = key
  const person = action.type === 'visit' ? action.id : 'media'
  o.memories.unshift({ person, text, season: w.season, week: w.week })
  o.memories = o.memories.slice(0, 40)
  return text
}

function conversation(w: WorldState, action: Extract<CareerAction, { id: string }>): string | null {
  const person = w.relationships[action.id]
  const p = w.players[w.playerId]
  let text: string
  if (action.type === 'visit' && person && person.id === action.id) {
    text = keepAppointment(w, person)
  } else if (action.type === 'interview' && ['bold', 'humble'].includes(action.id)) {
    const bold = action.id === 'bold'
    if (!statement(w, bold)) return null
    p.reputation.media = clamp(p.reputation.media + (bold ? 4 : 1), 0, 100)
    p.reputation.fanbase = clamp(p.reputation.fanbase + (bold ? 2 : 1), 0, 100)
    adjustRoleTrust(w, 'teammate', bold ? -2 : 2)
    text = bold ? '公开争取主力，媒体热度提升，队友信任下降' : '把功劳归给团队，队友信任提升'
  } else return null
  return text
}

function negotiateAbroad(w: WorldState, id: string) {
  const offer = foreignOffers(w).find(o => o.id === id)
  return offer ? negotiate(w, offer, foreignOffers) : null
}

function apply(w: WorldState, action: CareerAction) {
  switch (action.type) {
    case 'negotiateAbroad': return negotiateAbroad(w, action.id)
    case 'charity': case 'camp': return activity(w, action.type === 'camp')
    case 'debrief': return debrief(w, action.id)
    case 'retain': return retain(w, action.id)
    case 'buyCar': case 'sellCar': return asset(w, action.type === 'buyCar')
    case 'sponsor': case 'shoot': return sponsor(w, action.type === 'sponsor')
    case 'visit': case 'interview': return socialize(w, action)
    default: return transferAction(w, action)
  }
}

export function careerAction(w: WorldState, action: CareerAction): string | null {
  if (w.retired || matchInProgress(w) || !w.office) return null
  const outcome = action.type === 'buyAsset' || action.type === 'sellAsset'
    ? manageAsset(w, action) : apply(w, action)
  if (!outcome) return null
  w.news.unshift({
    id: ['office', w.season, w.week, w.day, action.type, w.office.sequence++].join(':'),
    season: w.season, week: w.week, day: w.day, title: outcome, body: outcome, kind: 'club',
  })
  w.news = w.news.slice(0, 80)
  return outcome
}

function sponsorshipReview(w: WorldState): void {
  const o = w.office!
  const deal = o.sponsor
  if (!deal || deal.due !== w.week) return
  if (!deal.fulfilled) {
    deal.misses++
    settleCash(w.finance, -deal.weekly)
    pushFinanceLedger(w, 'expense', -deal.weekly, '代言违约金')
  }
  if (deal.misses >= 2 || w.week === w.totalWeeks) {
    w.finance.sponsorships = w.finance.sponsorships.filter(d => d.name !== deal.name)
    delete o.sponsor
    return
  }
  deal.fulfilled = false
  deal.due = Math.min(w.totalWeeks, w.week + 4)
}

export function officeSunday(w: WorldState): void {
  const o = w.office
  if (!o) return
  if (o.carValue) {
    settleCash(w.finance, -CAR_UPKEEP)
    pushFinanceLedger(w, 'expense', -CAR_UPKEEP, '车辆养护')
    o.carValue = Math.round(o.carValue * 0.994)
  }
  maintainAssets(w)
  paidMarket(w)
  sponsorshipReview(w)
  staffReview(w)
  reviewPromises(w)
}

function isBidDeadline(w: WorldState) {
  const end = windowEnd(w.week)
  if (!end || w.week !== offerDeadline(w.week)) return false
  if (w.week === end) return true
  return Boolean(w.office && !w.office.loan && w.office.signed !== w.season + ':' + end)
}

export function officeDeadline(w: WorldState): boolean {
  if (w.day === 7 && w.week === w.totalWeeks && !w.office?.precontract &&
      w.players[w.playerId].contract.endSeason === w.season) return true
  return w.day === 7 && (isBidDeadline(w) || w.staff.some(m => m.approached) ||
    (w.office?.sponsor?.due === w.week && !w.office.sponsor.fulfilled))
}

export function officeSeasonEnd(w: WorldState) {
  if (!w.office) return
  returnLoan(w, true)
  w.office.counter = {}
  w.office.refused = []
}
