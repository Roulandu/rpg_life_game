import { ATTR_KEYS, challenges, computeClubStrength, overall } from '../domain'
import type { ChallengeId, Player, WorldState } from '../domain'
import { updateChallenge } from './challenge'
import { playDay } from './day'

function veteran(w: WorldState, p: Player, age: number) {
  p.age = age
  p.birthYear = w.season - age
  for (const key of ATTR_KEYS) p.attributes[key] = Math.min(92, p.attributes[key] + 17)
  p.potential = Math.max(p.potential, Math.ceil(overall(p)))
  p.contract.endSeason = w.season
}

function keeper(w: WorldState, p: Player) {
  const starter = w.clubs[w.clubId].squadIds.map(id => w.players[id])
    .filter(other => !other.isUser && other.position === 'GK').sort((a, b) => overall(b) - overall(a))[0]
  if (!starter || p.position !== 'GK') throw new Error('剧本需要门将和受伤的主力门将')
  starter.injury = { kind: '肩部受伤', severity: 2, daysLeft: 56 }
  p.squadRole = 'rotation'
}

function competitiveStart(w: WorldState, id: ChallengeId, p: Player) {
  const level = computeClubStrength(w.clubs[w.clubId], w.players, { excludePlayerId: p.id }).overall
  const targets: Partial<Record<ChallengeId, number>> = {
    keeper: level - 3, bench: level - 5, rescue: level + 2, comeback: level - 4, nation: 78,
  }
  const target = targets[id]
  if (!target) return
  const increase = Math.max(0, Math.ceil(target - overall(p)))
  for (const key of ATTR_KEYS) p.attributes[key] = Math.min(96, p.attributes[key] + increase)
  p.potential = Math.max(p.potential, Math.ceil(overall(p)))
}

function prepare(w: WorldState, id: ChallengeId) {
  const p = w.players[w.playerId]
  if (id === 'contract' || id === 'dance') veteran(w, p, id === 'dance' ? 35 : 31)
  if (id === 'keeper') keeper(w, p)
  if (id === 'comeback') {
    p.injury = { kind: '膝伤康复', severity: 2, daysLeft: 42 }
    p.potential = Math.max(90, p.potential)
    p.sharpness = 30
  }
  if (id === 'bench') p.squadRole = 'rotation'
  competitiveStart(w, id, p)
  w.clubs[w.clubId].strength = computeClubStrength(w.clubs[w.clubId], w.players)
  if (id === 'rescue') {
    for (let i = 0; i < (w.totalWeeks - 10) * 7; i++) playDay(w, { autoResolve: true })
  }
}

export function startChallenge(w: WorldState, id: ChallengeId) {
  const data = w.office?.challenges
  if (!data || data.current || w.week !== 1 || w.day !== 1 || w.seasonSummaries.length || !Object.hasOwn(challenges, id)) {
    throw new Error('只能在新生涯选择一次挑战')
  }
  prepare(w, id)
  data.current = { id, club: w.clubId, initialCash: w.finance.balance, season: w.season,
    status: 'active', progress: '挑战开始' }
  updateChallenge(w)
}
