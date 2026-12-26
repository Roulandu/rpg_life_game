import { nations, offerDeadline, offerId, overall, windowEnd } from '../domain'
import type { WorldState } from '../domain'
import { createRng } from '../lib'
import { divisions, saveStandings } from './foreignStandings'
import { prepareDestination } from './foreignCalendar'
import { affordable, scouting } from './recruitment'
import { advised, agentRates } from './agentAdvice'
import { contractTerms, transferPrice } from './contractTerms'
import { rememberLeague } from './leagueArchive'
import { retainHome } from './loans'
import { sign } from './transfers'
import { matchInProgress } from './dayContext'

type Destination = Pick<WorldState, 'players' | 'clubs' | 'leagues'>

export function foreignOffers(w: WorldState) {
  const p = w.players[w.playerId]
  const end = windowEnd(w.week)
  if (w.retired || !end || matchInProgress(w)) return []
  if (!w.office || w.office.loan || w.office.signed === w.season + ':' + end) return []
  if (!w.international || w.international.start > w.season) return []
  const rng = createRng(w.seed, 'abroad', w.season, end)
  const countries = nations.filter(n => n.code !== w.clubs[w.clubId].countryCode)
  const raise = agentRates(w).raisePercent / 100
  const standard = overall(p) + (p.potential - overall(p)) * 0.3
  return rng.shuffle(countries).slice(0, 4).flatMap(country => {
    const { teams, state } = divisions(w, country.code)
    const top = state.top.map(id => teams.get(id)!).filter(t => t.strength <= standard + 8)
    const targets = top.length ? top : state.lower.map(id => teams.get(id)!).filter(t => t.strength <= standard + 8)
    const base = Math.round(p.contract.wageWeekly * rng.float(1.03, 1.26))
    const candidate = targets.map(team => scouting(w, team))
      .filter(c => c.interested && affordable(w, c.funds, { wage: base, bonus: base * 3, fee: 0 }))
      .sort((a, b) => b.score - a.score)[0]
    if (!candidate) return []
    const { team: club, fit } = candidate
    const id = offerId(w.season + ':abroad:' + end + ':' + club.id, w.week)
    const rounds = w.office!.counter[id] ?? 0
    const wage = Math.round(base * (1 + rounds * raise))
    const next = Math.round(base * (1 + (rounds + 1) * raise))
    const price = transferPrice(p, club.strength * 240000)
    const canNegotiate = rounds < 2 && affordable(w, candidate.funds, { ...price, wage: next, bonus: next * 3 })
    if (w.office!.refused.includes(id) || !affordable(w, candidate.funds, { ...price, wage, bonus: wage * 3 })) return []
    return [advised(w, { id, loanId: id + ':loan', expiresWeek: offerDeadline(w.week), country: country.nameZh, name: club.name, clubId: club.id,
      fit, loan: false, rounds, ...price, ...contractTerms(wage), canNegotiate,
      bonus: wage * 3, wage, promise: overall(p) >= club.strength ? '主力竞争' : '轮换培养' })]
  }).slice(0, 2)
}

/** 签约前回放目标国家已完成的场次，不补发工资、奖金或球员出场。 */
export function signAbroad(w: WorldState, id: string, destination: Destination): string | null {
  const bid = foreignOffers(w).find(o => o.id === id || o.loanId === id)
  if (!bid || !destination.clubs[bid.clubId]) return null
  const offer = id === bid.loanId ? {
    ...bid, id, loan: true, wage: w.players[w.playerId].contract.wageWeekly, fee: 0, bonus: 0,
  } : bid
  const code = destination.clubs[offer.clubId].countryCode
  const funds = w.departed?.[code]?.clubs[offer.clubId] ?? destination.clubs[offer.clubId]
  if (!affordable(w, funds, offer)) return null
  const user = w.players[w.playerId]
  const fixtures = prepareDestination(w, destination, offer.clubId)
  const old = w.clubs[w.clubId]
  saveStandings(w, old.countryCode)
  if (offer.loan) retainHome(w)
  else rememberLeague(w, offer.fee)
  w.clubs = { ...destination.clubs, [old.id]: old }
  w.players = { ...w.players, ...destination.players }
  const note = sign(w, offer)
  w.clubs = destination.clubs
  w.players = { ...destination.players, [user.id]: user }
  w.leagues = destination.leagues
  w.fixtures = fixtures
  w.lastMatch = null
  delete w.international!.qualified
  if (w.international!.cup?.season !== w.season) delete w.international!.cup
  delete w.international!.playoffs
  w.news.unshift({ id: offer.id, title: note, body: '加盟' + offer.country + '联赛。',
    kind: 'club', season: w.season, week: w.week, day: w.day })
  return note
}
