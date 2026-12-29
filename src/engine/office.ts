import { repayTeammateLoan } from './teammateLoan'
import { playFarewell, startFarewell } from './farewell'
import { legendAction } from './legendWall'
import { fund } from './foundation'
import { designSignature, teachSignature } from './signature'
import { fameAction } from './fame'
import { fameDeadline, reviewFame } from './fameReview'
import { familyAction } from './family'
import { reviewFamily } from './familyLife'
import { positionAction } from './retraining'
import { remember } from './museum'
import { celebrate } from './celebration'
import { chooseShirt } from './shirts'
import { applyCaptaincy, handOver } from './captaincy'
import { acceptPlan, reviewCoach } from './coaching'
import { choosePartner } from './partnership'
import { rivalChallenge } from './rival'
import { renewStaff, staffSession, offSeasonTeam } from './staffContracts'
import { staffTalk } from './staffRoster'
import { startStory } from './afterHours'
import { listen } from './contactMemory'
import { validContact, CAR_COST, CAR_UPKEEP, offerDeadline, windowEnd } from '../domain'
import type { CareerAction, WorldState } from '../domain'
import { manageAsset, maintainAssets } from './personalAssets'
import { sponsorAction, sponsorshipReview } from './sponsorship'
import { paidMarket } from './paidMarket'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'
import { swapShirt } from './souvenirs'
import { matchInProgress } from './dayContext'
import { debrief, dueAppointment, keepAppointment, reviewPromises } from './socialStory'
import { interview } from './media'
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
  const person = action.type === 'interview' ? 'media' : action.id
  o.memories.unshift({ person, text, season: w.season, week: w.week })
  o.memories = o.memories.slice(0, 40)
  return text
}

function conversation(w: WorldState, action: Extract<CareerAction, { id: string }>): string | null {
  if (action.type === 'interview') return interview(w, action.id)
  const person = w.relationships[action.id]
  if (!person || person.id !== action.id || !validContact(person) || ['media', 'fan'].includes(person.role)) return null
  return action.type === 'listen' ? listen(w, person) : keepAppointment(w, person)
}

function negotiateAbroad(w: WorldState, id: string) {
  const offer = foreignOffers(w).find(o => o.id === id)
  return offer ? negotiate(w, offer, foreignOffers) : null
}

function clubAction(w: WorldState, action: CareerAction) {
  if (action.type.endsWith('Position')) return positionAction(w, action)
  if (action.type === 'fund') return fund(w, action.id)
  if (action.type === 'fame') return fameAction(w, action.id)
  if (action.type === 'remember') return remember(w, action.id)
  if (action.type === 'shirt') return chooseShirt(w, action)
  if (action.type === 'captain') return applyCaptaincy(w, action.id)
  if (action.type === 'coachPlan') return acceptPlan(w, action.id)
  if (action.type === 'partner') return choosePartner(w, action.id)
  return transferAction(w, action)
}

function apply(w: WorldState, action: CareerAction) {
  switch (action.type) {
    case 'designSignature': return designSignature(w, action)
    case 'teachSignature': return teachSignature(w, action.id)
    case 'negotiateAbroad': return negotiateAbroad(w, action.id)
    case 'charity': case 'camp': return activity(w, action.type === 'camp')
    case 'debrief': return debrief(w, action.id)
    case 'retain': return retain(w, action.id)
    case 'sponsor': case 'shoot': case 'brandVisit': case 'renewSponsor': return sponsorAction(w, action.type)
    default: return clubAction(w, action)
  }
}

function dispatch(w: WorldState, action: CareerAction) {
  if (action.type === 'rivalChallenge') return rivalChallenge(w)
  if (action.type === 'renewStaff') return renewStaff(w, action.id)
  if (action.type === 'staffSession') return staffSession(w, action.id)
  if (action.type === 'staffTalk') return staffTalk(w, action.id)
  if (action.type === 'buyCar' || action.type === 'sellCar') return asset(w, action.type === 'buyCar')
  if (action.type === 'visit' || action.type === 'listen' || action.type === 'interview') return socialize(w, action)
  if (action.type === 'buyAsset' || action.type === 'sellAsset') return manageAsset(w, action)
  return apply(w, action)
}

export function careerAction(w: WorldState, action: CareerAction): string | null {
  if (action.type === 'farewell') return startFarewell(w, action.host, action.guests)
  if (action.type === 'exhibition') return playFarewell(w, action)
  if (action.type === 'legend') return legendAction(w, action.id)
  if (action.type === 'familyLife') return matchInProgress(w) ? null : familyAction(w, action.id)
  if (action.type === 'swapShirt') return matchInProgress(w) ? null : swapShirt(w, action)
  return activeCareer(w, action)
}

function activeCareer(w: WorldState, action: CareerAction) {
  if (w.retired || !w.office) return null
  if (action.type === 'celebrate') return celebrate(w, action)
  if (action.type === 'handOver') return handOver(w, action.id)
  if (matchInProgress(w)) return null
  const outcome = dispatch(w, action)
  if (!outcome) return null
  announce(w, action, outcome)
  return outcome
}

function announce(w: WorldState, action: CareerAction, outcome: string) {
  if ((action.type === 'interview' && action.id === 'provocative') ||
    (action.type === 'debrief' && action.id === 'challenge')) startStory(w, 'press')
  const media = action.type === 'interview' || action.type === 'debrief'
  w.news.unshift({
    id: ['office', w.season, w.week, w.day, action.type, w.office!.sequence++].join(':'),
    season: w.season, week: w.week, day: w.day, title: media ? outcome.split('。')[0] : outcome,
    body: outcome, kind: media ? 'media' : 'club',
  })
  w.news = w.news.slice(0, 80)
}

export function officeSunday(w: WorldState): void {
  repayTeammateLoan(w)
  const o = w.office
  if (!o) return
  if (o.carValue) {
    settleCash(w.finance, -CAR_UPKEEP)
    pushFinanceLedger(w, 'expense', -CAR_UPKEEP, '车辆养护', 'maintenance')
    o.carValue = Math.round(o.carValue * 0.994)
  }
  reviewFamily(w)
  reviewFame(w)
  maintainAssets(w)
  paidMarket(w)
  sponsorshipReview(w)
  staffReview(w)
  reviewPromises(w)
  reviewCoach(w)
}

function isBidDeadline(w: WorldState) {
  const end = windowEnd(w.week)
  if (!end || w.week !== offerDeadline(w.week)) return false
  if (w.week === end) return true
  return Boolean(w.office && !w.office.loan && w.office.signed !== w.season + ':' + end)
}

function expiringContract(w: WorldState) {
  return w.week === w.totalWeeks && !w.office?.precontract && w.players[w.playerId].contract.endSeason === w.season
}

export function officeDeadline(w: WorldState): boolean {
  if ((w.day === 1 || w.day === 7) && dueAppointment(w)) return true
  if (fameDeadline(w)) return true
  if (w.day !== 7) return false
  return expiringContract(w) || isBidDeadline(w) || w.staff.some(m => m.approached) ||
    (w.office?.sponsor?.due === w.week && !w.office.sponsor.fulfilled)
}

export function officeSeasonEnd(w: WorldState) {
  if (!w.office) return
  offSeasonTeam(w)
  returnLoan(w, true)
  w.office.counter = {}
  w.office.refused = []
}
