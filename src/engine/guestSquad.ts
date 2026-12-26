import { ATTR_KEYS, clamp, computeClubStrength, nameZhFor, nationalPools, nationalRules, nationalPositions, nations, nationOf, overall } from '../domain'
import type { Club, CupTeam, Player, Position, WorldState } from '../domain'
import { createRng } from '../lib'

export const slots: Position[] = nationalPositions.slice(0, 18)

type Tier = keyof typeof nationalRules

export function makeGuest(w: WorldState, team: CupTeam, slot: number, tier?: Tier): Player {
  const id = 'guest:' + team.id + ':' + slot
  const rng = createRng(w.seed, 'guest', w.season, id)
  const position = nationalPositions[slot]
  const source = Object.values(w.players).find(p => !p.isUser && p.position === position)!
  const nationality = tier ? team.name : nationOf(team.id.split(':')[1])
  const pool = nationalPools[nationality] ?? nationalPools['英格兰']
  const first = rng.pick(pool.first)
  const last = rng.pick(pool.last)
  const name = ['中国', '韩国', '日本'].includes(nationality) ? last + first : first + ' ' + last
  const age = tier ? rng.int(nationalRules[tier].min, Math.min(32, nationalRules[tier].max)) : rng.int(21, 31)
  const attributes = { ...source.attributes }
  const target = team.strength - Math.max(0, 22 - age) * 3 + rng.int(-6, 3)
  const diff = target - overall(source)
  for (const key of ATTR_KEYS) attributes[key] = clamp(Math.round(attributes[key] + diff), 10, 96)
  return {
    ...source, id, position, attributes, name, nameZh: nameZhFor(name, nationality), nationality,
    clubId: team.id, age, birthYear: w.season - age, injury: null, fitness: 96, form: 55, history: [], careerStats: [],
    contract: { ...source.contract, clubId: team.id },
    seasonStats: { season: w.season, clubId: team.id, goals: 0, assists: 0, minutes: 0, starts: 0,
      appearances: 0, ratingCount: 0, ratingSum: 0, redCards: 0, yellowCards: 0 },
  }
}

export function guestSquad(w: WorldState, team: CupTeam, tier?: Tier) {
  return slots.map((_, index) => {
    const guest = makeGuest(w, team, index, tier)
    w.players[guest.id] = guest
    return guest.id
  })
}

export function addOpponent(w: WorldState, team: CupTeam, tier?: Tier) {
  if (w.clubs[team.id]) return
  const base = w.clubs[w.clubId]
  const countryCode = tier ? nations.find(n => n.nameZh === team.name)?.code : team.id.split(':')[1]
  const club: Club = {
    ...base, id: team.id, nameZh: team.name + (tier ?? ''), nameEn: team.name,
    stadium: team.name + '球场', city: team.name, countryCode: countryCode ?? 'INT',
    reputation: team.strength, leagueId: 'guest', squadIds: guestSquad(w, team, tier),
  }
  club.strength = computeClubStrength(club, w.players)
  w.clubs[club.id] = club
}

/** 只为这场比赛投影国家队名单，玩家真实俱乐部和合同从不换队。 */
export function internationalView(w: WorldState): WorldState {
  const live = w.international?.live
  if (!live?.tier || !live.squad) return w
  const base = w.clubs[w.clubId]
  const country = w.players[w.playerId].nationality
  const team = { ...base, nameZh: country + live.tier, stadium: country + '国家体育场', squadIds: live.squad }
  return { ...w, clubs: { ...w.clubs, [w.clubId]: team } }
}
