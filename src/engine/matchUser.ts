import { awaitingDebut, coachScore, traitLevel, clamp, displayName, overall, positionGroup, round1, styleFit, userEntryMinuteOf } from '../domain'
import type { Club, MatchEventLine, MatchReport, Player, WorldState } from '../domain'
import type { Rng } from '../lib'
import { computeClubStrength, selectLineup } from '../domain'
import { pickInjuryKind } from './matchGoals'
import { grantExp, ratingToExp } from './growth'
import { staffInjuryChance, staffInjuryDays } from './staff'
import { adjustRelationship, adjustRoleTrust, coachTrust, getRelationshipByRole } from './relationships'

export interface SelectionResult {
  started: boolean
  minutes: number
}

/** 入选评分：能力差、教练信任、身体状态与风格契合度共同决定，纯函数便于回归验证。 */
export function selectionScore(
  club: Club,
  user: Player,
  squadOverallWithoutUser: number,
  trust: number,
): number {
  return (
    (overall(user) - squadOverallWithoutUser) * 2.2 +
    (trust - 50) * 0.22 +
    (user.fitness - 70) * 0.2 +
    (user.form - 50) * 0.12 +
    (user.sharpness - 50) * 0.08 +
    (styleFit(user, club.style) - 0.5) * 12
  )
}

function selectionContext(world: WorldState, club: Club) {
  const user = world.players[world.playerId]
  const team = computeClubStrength(club, world.players, { excludePlayerId: user.id })
  const eligible = selectLineup(club, world.players, { excludePlayerId: user.id })
    .filter(p => !p.injury && p.position === user.position)
    .sort((a, b) => overall(a) - overall(b))
  const rival = eligible[0] ?? club.squadIds.map(id => world.players[id])
    .filter(p => !p.isUser && !p.injury && p.position === user.position)
    .sort((a, b) => overall(b) - overall(a))[0]
  const target = team.overall * 0.8 + (rival ? overall(rival) : team.overall) * 0.2
  const trust = coachTrust(world)
  const memory = world.office?.pitch?.memories.find(m => m.club === club.id && m.minute)
  const formBonus = memory?.reaction === 'break' ? 3 : 0
  const bonus = world.international?.live?.tier ? 0 : coachScore(world) + formBonus
  return { rivalId: rival?.id, trust, score: selectionScore(club, user, target, trust) + bonus }
}

export function selectionAdvice(world: WorldState) {
  const user = world.players[world.playerId]
  const context = selectionContext(world, world.clubs[world.clubId])
  const score = context.score
  let role = '暂未入选'
  if (user.injury) role = '伤停'
  else if (user.fitness < 38) role = '需要恢复'
  else if (score >= -3.5) role = '首发热门'
  else if (score >= -9) role = '竞争首发'
  else if (user.fitness >= 45 && earnedMinutes(world, world.clubs[world.clubId])) role = '轮换机会'
  else if (score >= -18 && user.fitness >= 45) role = '替补竞争'
  return { ...context, role }
}

function earnedMinutes(world: WorldState, club: Club) {
  if (world.international?.live?.tier) return false
  const history = world.office?.pitch?.memories.filter(m => m.club === club.id) ?? []
  return entitled(history)
}

function entitled(history: import('../domain').MatchMemory[]) {
  const played = history.findIndex(m => m.reaction !== 'bench')
  const last = history[played]
  if (history[0]?.rotation) return true
  if (!last) return false
  return last.rotation || (played > 0 && Boolean(last.next) && last.reaction === 'return')
}

export function determineUserSelection(
  world: WorldState,
  club: Club,
  rng: Rng,
): SelectionResult {
  const user = world.players[world.playerId]
  if (!user || user.injury || user.fitness < 26) return { started: false, minutes: 0 }

  const { score } = selectionContext(world, club)

  if (user.fitness >= 38 && (score >= -3.5 || (score >= -9 && rng.chance(0.55)))) {
    return { started: true, minutes: 90 }
  }
  if (user.fitness < 45) return { started: false, minutes: 0 }
  return benchMinutes(world, club, rng, score)
}

function benchMinutes(world: WorldState, club: Club, rng: Rng, score: number) {
  if (awaitingDebut(world)) return { started: false, minutes: 30 }
  if (earnedMinutes(world, club)) return { started: false, minutes: rng.int(15, 30) }
  if (score >= -18 && rng.chance(0.45)) {
    return { started: false, minutes: rng.int(15, 30) }
  }
  return { started: false, minutes: 0 }
}

interface UserRatingInput {
  user: Player
  goals: number
  assists: number
  goalsFor: number
  goalsAgainst: number
  minutes: number
  played: boolean
  rng: Rng
  keyMomentDelta?: number
}

export function computeUserRating(input: UserRatingInput): number | null {
  if (!input.played) return null
  const { user } = input
  const resultBonus = input.goalsFor > input.goalsAgainst ? 0.3 : input.goalsFor < input.goalsAgainst ? -0.25 : 0
  let rating =
    6.35 +
    resultBonus +
    input.rng.normal(0, 0.35)
  if (user.position === 'GK') rating += input.goalsAgainst === 0 ? 0.7 : -0.15 * input.goalsAgainst
  if (positionGroup(user.position) === 'DEF') rating += input.goalsAgainst === 0 ? 0.35 : 0
  if (input.minutes < 90) rating = 6 + (rating - 6) * (input.minutes / 90)
  // 出场时间只折算常规表现，实际改变战局的贡献完整计入。
  rating += input.goals * 0.95 + input.assists * 0.65 + (input.keyMomentDelta ?? 0)
  return clamp(round1(rating), 4.3, 9.9)
}

interface UserMatchEvents {
  events: MatchEventLine[]
  injured: boolean
}

export function rollUserMatchEvents(
  world: WorldState,
  user: Player,
  report: MatchReport,
  rng: Rng,
): UserMatchEvents {
  const events: MatchEventLine[] = []
  let injured = false
  // 登场窗口之外不写主角的事件，但不能改变抽签次数：先照原顺序 roll，再把分钟上钳到登场分钟。
  const entry = userEntryMinuteOf(report)
  if (rng.chance(0.06)) {
    user.seasonStats.yellowCards += 1
    events.push({
      minute: Math.max(entry, rng.int(15, 85)),
      type: 'card',
      text: `${displayName(user)} 因一次战术犯规吃到黄牌。`,
      isUser: true,
    })
  }
  const raw = 0.012 * (1 + (100 - user.fitness) / 100) * (user.position === 'GK' ? 0.5 : 1)
  const risk = raw * (1 + traitLevel(world.office?.behavior, 'fragile') * 0.1)
  if (rng.chance(staffInjuryChance(world, risk))) {
    injured = true
    user.injury = {
      kind: pickInjuryKind(rng),
      daysLeft: staffInjuryDays(world, rng.int(14, 56)),
      severity: rng.int(1, 3),
    }
    events.push({
      minute: Math.max(entry, rng.int(20, 88)),
      type: 'injury',
      text: `${displayName(user)} 在对抗中受伤，无法坚持比赛。`,
      isUser: true,
    })
  }
  if (report.userGoals === 0 && report.userAssists === 0 && rng.chance(0.3)) {
    events.push({
      minute: Math.max(entry, rng.int(10, 85)),
      type: 'chance',
      text:
        user.position === 'GK'
          ? `${displayName(user)} 做出一次关键扑救，阻止了对手的必进球。`
          : `${displayName(user)} 在禁区内制造威胁，可惜射门稍稍偏出。`,
      isUser: true,
    })
  }
  return { events, injured }
}

interface UserMatchInput {
  world: WorldState
  user: Player
  rating: number | null
  goals: number
  assists: number
  goalsFor: number
  goalsAgainst: number
  played: boolean
  minutes: number
  rng: Rng
}

function updateSeasonStats(input: UserMatchInput): void {
  const { user, rating, goals, assists, played } = input
  user.seasonStats.appearances += played ? 1 : 0
  user.seasonStats.goals += goals
  user.seasonStats.assists += assists
  if (rating != null) {
    user.seasonStats.ratingSum += rating
    user.seasonStats.ratingCount += 1
  }
}

function updatePhysicalState(user: Player, played: boolean, rng: Rng): void {
  if (played) {
    user.fitness = clamp(user.fitness - (12 + rng.int(0, 10)), 20, 100)
    user.sharpness = clamp(user.sharpness + 6, 0, 100)
  } else {
    user.fitness = clamp(user.fitness + 5, 0, 100)
    user.sharpness = clamp(user.sharpness - 1, 0, 100)
  }
}

function updateMoraleAndConfidence(
  user: Player,
  input: UserMatchInput,
  result: 'win' | 'loss' | 'draw',
): void {
  const { rating, goals, assists, played } = input
  let moraleDelta = result === 'win' ? 4 : result === 'loss' ? -3 : 0
  if (played && rating != null && rating >= 7.5) moraleDelta += 2
  if (!played) moraleDelta -= 1
  user.morale = clamp(user.morale + moraleDelta, 0, 100)

  let confidenceDelta = goals * 3 + assists * 2
  if (rating != null) {
    if (rating >= 7.5) confidenceDelta += 2
    else if (rating < 6) confidenceDelta -= 2
  }
  user.confidence = clamp(user.confidence + confidenceDelta, 0, 100)
}

function updateCoachRelationship(world: WorldState, rating: number | null): void {
  const coachDelta =
    rating == null
      ? 0
      : rating >= 8.2
        ? 3
        : rating >= 7.2
          ? 1.5
          : rating < 6
            ? -2
            : 0.5
  adjustRelationship(getRelationshipByRole(world, 'coach'), coachDelta)
  if (rating != null && rating >= 7.5) {
    adjustRoleTrust(world, 'teammate', 1)
  }
}

function updateReputation(world: WorldState, user: Player, rating: number | null, goals: number, assists: number): void {
  const mediaDelta = goals * 1.5 + assists + (rating != null && rating >= 7.5 ? 1 : rating != null && rating < 6 ? -1 : 0)
  if (mediaDelta === 0) return
  user.reputation.media = clamp(user.reputation.media + mediaDelta, 0, 100)
  user.reputation.fanbase = clamp(user.reputation.fanbase + Math.max(-1, mediaDelta * 0.8), 0, 100)
  user.reputation.local = clamp(user.reputation.local + Math.max(-1, mediaDelta * 0.6), 0, 100)
  user.reputation.national = clamp(user.reputation.national + Math.max(-0.5, mediaDelta * 0.35), 0, 100)
  adjustRelationship(getRelationshipByRole(world, 'media'), mediaDelta)
  adjustRelationship(getRelationshipByRole(world, 'fan'), mediaDelta * 0.8)
}

export function updateUserAfterMatch(input: UserMatchInput): void {
  const { world, user, rating, goals, assists, goalsFor, goalsAgainst, played } = input
  const result = goalsFor > goalsAgainst ? 'win' : goalsFor < goalsAgainst ? 'loss' : 'draw'
  updateSeasonStats(input)
  updatePhysicalState(user, played, input.rng)
  if (rating != null) {
    user.form = clamp(round1(user.form + (rating - 6.7) * 5), 0, 100)
  } else {
    user.form = clamp(round1(user.form - 1), 0, 100)
  }
  updateMoraleAndConfidence(user, input, result)
  updateCoachRelationship(world, rating)
  updateReputation(world, user, rating, goals, assists)
  grantExp(world, ratingToExp({ rating, minutes: input.minutes, goals, assists }), 'match')
}
