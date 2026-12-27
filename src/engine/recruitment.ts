import { coachPreference, coachProfile, overall, windowEnd } from '../domain'
import type { Club, CupTeam, Player, WorldState } from '../domain'
import { createRng } from '../lib'

type Funds = Pick<Club, 'budget' | 'wageBudget'>
type Cost = { wage: number; bonus: number; fee: number }

export function affordable(w: WorldState, funds: Funds, cost: Cost) {
  const pay = cost.wage * w.totalWeeks + cost.bonus
  return Number.isSafeInteger(pay) && pay > 0 && pay <= funds.wageBudget
    && Number.isSafeInteger(cost.fee) && cost.fee >= 0 && cost.fee <= funds.budget
}

function depth(p: Player) {
  if (p.position === 'CB') return 4
  return p.position === 'CM' ? 3 : 2
}

function assessment(p: Player, funds: Funds, rivals: number, strongest: number, estimated: boolean) {
  const shortage = depth(p) - rivals
  const need = shortage > 0 ? '急需补强' : shortage === 0 ? '竞争上岗' : '阵容拥挤'
  const ability = overall(p)
  const growth = Math.max(0, p.potential - ability) * (p.age < 23 ? 0.4 : 0.1)
  const edge = ability - strongest
  const score = edge + growth + p.reputation.national * 0.1 + shortage * 5
  const fit = { rivals, strongest, need, estimated, wageLimit: funds.wageBudget, feeLimit: funds.budget }
  return { fit, score, interested: shortage >= -1 && score >= -12 }
}

function coachFit(w: WorldState, id: string, result: ReturnType<typeof assessment>) {
  const info = coachProfile(w.seed, id)
  const coachBonus = coachPreference(w.players[w.playerId], info)
  return { ...result, score: result.score + coachBonus,
    fit: { ...result.fit, coachBonus, philosophy: info.title, attr: info.attr } }
}

export function recruitment(w: WorldState, club: Club) {
  const p = w.players[w.playerId]
  const same = club.squadIds.map(id => w.players[id]).filter(other => other?.position === p.position)
  const base = assessment(p, club, same.length, Math.max(0, ...same.map(overall)), false)
  const result = coachFit(w, club.coach.id, base)
  const noise = createRng(w.seed, 'interest', w.season, windowEnd(w.week), club.id).float(-3, 3)
  const level = club.tier === 1 ? 3 : 0
  return { ...result, club, score: result.score + noise - level }
}

/** 未展开的海外俱乐部只做球探估算，成交前用生成后的真实预算复核。 */
export function scouting(w: WorldState, team: CupTeam) {
  const p = w.players[w.playerId]
  const rng = createRng(w.seed, 'scout', w.season, windowEnd(w.week), team.id, p.position)
  const saved = w.departed?.[team.id.split(':')[1]]?.clubs[team.id]
  const funds = saved ?? { budget: team.strength * 250000, wageBudget: team.strength * 180000 }
  const rivals = depth(p) + rng.int(-1, 1)
  const strongest = Math.round(team.strength + rng.float(-5, 3))
  const base = assessment(p, funds, rivals, strongest, true)
  return { ...coachFit(w, saved?.coach.id ?? 'coach:' + team.id, base), team, funds }
}