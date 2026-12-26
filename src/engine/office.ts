import { CAR_COST, CAR_UPKEEP, clamp, offerDeadline, windowEnd } from '../domain'
import type { CareerAction, WorldState } from '../domain'
import { manageAsset, maintainAssets } from './personalAssets'
import { sponsorAction, sponsorshipReview } from './sponsorship'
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

export { sponsorOffer } from './sponsorship'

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
    case 'sponsor': case 'shoot': case 'brandVisit': case 'renewSponsor': return sponsorAction(w, action.type)
    case 'visit': case 'interview': return socialize(w, action)
    default: return transferAction(w, action)
  }
}

function dispatch(w: WorldState, action: CareerAction) {
  if (action.type === 'buyCar' || action.type === 'sellCar') return asset(w, action.type === 'buyCar')
  if (action.type === 'buyAsset' || action.type === 'sellAsset') return manageAsset(w, action)
  return apply(w, action)
}

export function careerAction(w: WorldState, action: CareerAction): string | null {
  if (w.retired || matchInProgress(w) || !w.office) return null
  const outcome = dispatch(w, action)
  if (!outcome) return null
  w.news.unshift({
    id: ['office', w.season, w.week, w.day, action.type, w.office.sequence++].join(':'),
    season: w.season, week: w.week, day: w.day, title: outcome, body: outcome, kind: 'club',
  })
  w.news = w.news.slice(0, 80)
  return outcome
}

export function officeSunday(w: WorldState): void {
  const o = w.office
  if (!o) return
  if (o.carValue) {
    settleCash(w.finance, -CAR_UPKEEP)
    pushFinanceLedger(w, 'expense', -CAR_UPKEEP, '车辆养护', 'maintenance')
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
