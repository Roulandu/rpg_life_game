import { computeClubStrength, foreignDivision, generateFixtures, nations, overall } from '../domain'
import type { WorldState } from '../domain'
import { createRng } from '../lib'
import { sign } from './transfers'
import { matchInProgress } from './dayContext'

type Destination = Pick<WorldState, 'players' | 'clubs' | 'leagues'>

export function foreignOffers(w: WorldState) {
  const p = w.players[w.playerId]
  if (w.retired || w.week !== 1 || w.day !== 1 || matchInProgress(w)) return []
  if (!w.office || w.office.loan || w.office.signed === w.season + ':4') return []
  if (!w.international || w.international.start > w.season) return []
  const rng = createRng(w.seed, 'abroad', w.season)
  const countries = nations.filter(n => n.code !== w.clubs[w.clubId].countryCode)
  const standard = overall(p) + (p.potential - overall(p)) * 0.3
  return rng.shuffle(countries).slice(0, 4).flatMap(country => {
    const targets = foreignDivision(country.code).filter(t => t.strength <= standard + 8)
    if (!targets.length) return []
    const club = rng.pick(targets)
    const wage = Math.round(p.contract.wageWeekly * rng.float(1.03, 1.26))
    return [{ id: w.season + ':abroad:' + club.id, country: country.nameZh, name: club.name, clubId: club.id,
      loan: false, rounds: 0, fee: Math.min(club.strength * 240000, Math.round(p.value * 0.7)),
      bonus: wage * 3, wage, promise: overall(p) >= club.strength ? '主力竞争' : '轮换培养' }]
  }).slice(0, 2)
}

/** 转会仅在首个比赛日之前开放，绝不重新生成已踢完或正在进行的场次。 */
export function signAbroad(w: WorldState, id: string, destination: Destination): string | null {
  const offer = foreignOffers(w).find(o => o.id === id)
  if (!offer || !destination.clubs[offer.clubId]) return null
  const user = w.players[w.playerId]
  for (const player of Object.values(destination.players)) {
    const shift = w.season - player.seasonStats.season
    player.birthYear += shift
    player.contract.startSeason += shift
    player.contract.endSeason += shift
    player.seasonStats.season = w.season
  }
  for (const club of Object.values(destination.clubs)) {
    club.strength = computeClubStrength(club, destination.players)
  }
  const old = w.clubs[w.clubId]
  w.clubs = { ...destination.clubs, [old.id]: old }
  w.players = { ...w.players, ...destination.players }
  const note = sign(w, offer)
  w.clubs = destination.clubs
  w.players = { ...destination.players, [user.id]: user }
  w.leagues = destination.leagues
  w.fixtures = generateFixtures(w.leagues, w.seed, w.season)
  delete w.international!.qualified
  delete w.international!.cup
  delete w.international!.playoffs
  w.news.unshift({ id: offer.id, title: note, body: '加盟' + offer.country + '联赛。',
    kind: 'club', season: w.season, week: 1, day: 1 })
  return note
}
