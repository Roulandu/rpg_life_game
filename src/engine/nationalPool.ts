import { nominateRival } from './rival'
import { nationalRules, computeOverall } from '../domain'
import type { CupTeam, NationalCandidate, WorldState } from '../domain'
import { createRng } from '../lib'
import { makeGuest, slots } from './guestSquad'

type Tier = keyof typeof nationalRules

function candidates(w: WorldState, country: string, tier: Tier, strength: number) {
  const record = w.international!
  const previous = record.pool
  if (previous?.season === w.season && previous.tier === tier && previous.country === country) return previous.players
  const team = { id: ['national', country, w.season, tier].join(':'), name: country, strength }
  const players = Array.from({ length: 23 }, (_, i) => {
    const { id, name, nameZh, age, attributes, position } = makeGuest(w, team, i, tier)
    return { id, name, nameZh, age, attributes, position }
  })
  nominateRival(w, players, tier)
  record.pool = { country, season: w.season, tier, players }
  return players
}

function shortlist(w: WorldState, players: NationalCandidate[]) {
  const ranked = players.map(p => {
    const rng = createRng(w.seed, 'call-up', p.id, w.week)
    return { p, rating: computeOverall(p.position, p.attributes) + rng.float(-2, 2) }
  }).sort((a, b) => b.rating - a.rating)
  return slots.map(position => {
    const index = ranked.findIndex(row => row.p.position === position)
    if (index < 0) throw new Error('国家队人才池缺少位置 ' + position)
    return ranked.splice(index, 1)[0].p
  })
}

/** 候选人的身份和属性独立于俱乐部。只在直播期间投影为临时比赛球员。 */
export function nationalSquad(w: WorldState, team: CupTeam, tier: Tier) {
  const pool = candidates(w, team.name, tier, team.strength)
  const selected = shortlist(w, pool)
  return selected.map((p, index) => {
    const guest = makeGuest(w, team, index, tier)
    w.players[p.id] = { ...guest, ...p, attributes: { ...p.attributes }, birthYear: w.season - p.age }
    return p.id
  })
}