import { setGamePlan } from './pitchStory'
import { claimPrime, studyLegacy } from './prime'
import { playFarewell, startFarewell } from './farewell'
import { legendAction } from './legendWall'
import { designSignature, teachSignature } from './signature'
import { positionAction } from './retraining'
import { remember } from './museum'
import { celebrate } from './celebration'
import { chooseShirt } from './shirts'
import { applyCaptaincy, handOver } from './captaincy'
import { acceptPlan, reviewCoach } from './coaching'
import { choosePartner } from './partnership'
import { replyToRival, rivalChallenge } from './rival'
import { renewStaff, staffSession, offSeasonTeam } from './staffContracts'
import { staffTalk } from './staffRoster'
import { startStory } from './afterHours'
import { listen } from './contactMemory'
import { validContact, offerDeadline, windowEnd } from '../domain'
import type { CareerAction, WorldState } from '../domain'
import { signSponsor } from './sponsorship'
import { paidMarket } from './paidMarket'
import { swapShirt } from './souvenirs'
import { matchInProgress } from './dayContext'
import { debrief, dueAppointment, keepAppointment, reviewPromises } from './socialStory'
import { interview } from './media'
import { activity, retain, staffReview } from './life'
import { foreignOffers } from './abroad'
import { negotiate, returnLoan, transferAction } from './transfers'


export { sponsorOffer } from './sponsorship'

function socialize(w: WorldState, action: CareerAction): string | null {
  const o = w.office!
  const key = w.season + ':' + w.week
  if (o.socialWeek === key || !('id' in action)) return null
  const p = w.players[w.playerId]
  const personRole = w.relationships[action.id]?.role
  const support = action.type !== 'interview' && (personRole === 'family' || (!!p.injury && personRole === 'teammate'))
  if (!support && p.fitness < 10) return null
  const text = conversation(w, action)
  if (!text) return null
  if (!support) p.fitness -= 3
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
  if (action.type === 'remember') return remember(w, action.id)
  if (action.type === 'shirt') return chooseShirt(w, action)
  if (action.type === 'captain') return applyCaptaincy(w, action.id)
  if (action.type === 'coachPlan') return acceptPlan(w, action.id)
  if (action.type === 'partner') return choosePartner(w, action.id)
  return transferAction(w, action)
}

function apply(w: WorldState, action: CareerAction) {
  switch (action.type) {
    case 'prime': return claimPrime(w, action.route)
    case 'studyLegacy': return studyLegacy(w)
    case 'designSignature': return designSignature(w, action)
    case 'teachSignature': return teachSignature(w, action.id)
    case 'negotiateAbroad': return negotiateAbroad(w, action.id)
    case 'camp': return activity(w)
    case 'debrief': return debrief(w, action.id)
    case 'retain': return retain(w, action.id)
    case 'sponsor': return signSponsor(w)
    default: return clubAction(w, action)
  }
}

function dispatch(w: WorldState, action: CareerAction) {
  if (action.type === 'rivalReply') return replyToRival(w, action.reply)
  if (action.type === 'rivalChallenge') return rivalChallenge(w)
  if (action.type === 'renewStaff') return renewStaff(w, action.id)
  if (action.type === 'staffSession') return staffSession(w, action.id)
  if (action.type === 'staffTalk') return staffTalk(w, action.id)
  if (action.type === 'visit' || action.type === 'listen' || action.type === 'interview') return socialize(w, action)
  return apply(w, action)
}

export function careerAction(w: WorldState, action: CareerAction): string | null {
  if (action.type === 'earnMinutes' || action.type === 'nextPlay') return setGamePlan(w, action)
  if (action.type === 'controlMode' || action.type === 'gamePlan') return setGamePlan(w, action)
  if (action.type === 'legacyPath') return chooseLegacy(w, action.id)
  if (action.type === 'farewell') return startFarewell(w, action.host, action.guests)
  if (action.type === 'exhibition') return playFarewell(w, action)
  if (action.type === 'legend') return legendAction(w, action.id)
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
  const o = w.office
  if (!o) return
  w.finance.sponsorships = w.finance.sponsorships.filter(d => d.endSeason >= w.season)
  paidMarket(w)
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
  if (w.day !== 7) return false
  return expiringContract(w) || isBidDeadline(w) || w.staff.some(m => m.approached)
}

export function officeSeasonEnd(w: WorldState) {
  if (!w.office) return
  offSeasonTeam(w)
  returnLoan(w, true)
  w.office.counter = {}
  w.office.refused = []
}

function chooseLegacy(w: WorldState, id: 'home' | 'mentor') {
  if (!w.retired || !w.office || w.office.legacyPath || !['home', 'mentor'].includes(id)) return null
  w.office.legacyPath = id
  return id === 'home' ? '回到故乡，陪伴家人' : '成为青训导师，把球场经验传给下一代'
}
