import { finishShot } from './liveMinute'
import { recordSignature } from './signature'
import { duoScorer, relayPartner } from './partnership'
import { settleSpirit } from './spirit'
import { countShot, advanceSequence, automaticAction, findAction } from './sequence'
import { clamp, displayName, round1 } from '../domain'
import type { KeyMoment, KeyMomentOption, MatchReport, MatchSide, Player, WorldState } from '../domain'
import { buildMediaReaction, outcomeText, refreshMatchNews, refreshScoreTimeline } from './keyMomentNarrative'
import { hasPendingKeyMoments } from './keyMomentGen'
import { finalizeLiveMatch } from './matchFinalize'
import { adjustRelationship, getRelationshipByRole } from './relationships'
import { advanceLiveMatch, applyLiveKeyMomentOutcome, userSideOf } from './liveMatch'

export { generateKeyMoments, hasPendingKeyMoments, pendingKeyMoments } from './keyMomentGen'
export type { KeyMomentRequest } from './keyMomentGen'

interface AppliedOutcome {
  success: boolean
  goal: boolean
  assist: boolean
  ratingDelta: number
  moraleDelta: number
  coachDelta: number
}

function findPendingOption(
  report: MatchReport,
  momentId: string,
  optionId: string,
): { moment: KeyMoment; choice: KeyMomentOption } | null {
  const moment = (report.keyMoments ?? []).find((item) => !item.outcome)
  if (!moment || moment.id !== momentId) return null
  const choice = findAction(moment, optionId)
  return choice ? { moment, choice } : null
}

function evaluateOption(roll: number, choice: KeyMomentOption): AppliedOutcome {
  const success = choice.successChance === 1 || roll < choice.successChance
  return {
    success,
    goal: success && Boolean(choice.goalOnSuccess),
    assist: success && Boolean(choice.assistOnSuccess),
    ratingDelta: success ? choice.ratingOnSuccess : choice.ratingOnFail,
    moraleDelta: success ? (choice.moraleOnSuccess ?? 0) : (choice.moraleOnFail ?? 0),
    coachDelta: success ? (choice.coachOnSuccess ?? 0) : (choice.coachOnFail ?? 0),
  }
}

function applyLivePlayerEffects(user: Player, outcome: AppliedOutcome): void {
  user.morale = clamp(user.morale + outcome.moraleDelta, 0, 100)
  user.confidence = clamp(user.confidence + (outcome.success ? 1 : -1), 0, 100)
}

function applyScoreEffects(
  world: WorldState,
  report: MatchReport,
  moment: KeyMoment,
  user: Player,
  outcome: AppliedOutcome,
): void {
  if (userSideOf(report, world) === 'home') {
    report.homeGoals += 1
    if (moment.minute <= 45 && report.halfTimeHomeGoals !== undefined) {
      report.halfTimeHomeGoals += 1
    }
  } else {
    report.awayGoals += 1
    if (moment.minute <= 45 && report.halfTimeAwayGoals !== undefined) {
      report.halfTimeAwayGoals += 1
    }
  }
  if (outcome.goal) {
    report.userGoals += 1
    user.seasonStats.goals += 1
  }
  if (outcome.assist) {
    report.userAssists += 1
    user.seasonStats.assists += 1
  }
  const fixture = world.fixtures[report.fixtureId]
  if (fixture) {
    fixture.homeGoals = report.homeGoals
    fixture.awayGoals = report.awayGoals
  }
}

function applyPlayerEffects(report: MatchReport, user: Player, outcome: AppliedOutcome): void {
  if (report.userRating != null) {
    const previous = report.userRating
    report.userRating = clamp(round1(previous + outcome.ratingDelta), 4.3, 9.9)
    user.seasonStats.ratingSum += report.userRating - previous
    user.form = clamp(round1(user.form + outcome.ratingDelta * 4), 0, 100)
    if (report.userRating >= 8.3) {
      report.motmName = displayName(user)
      report.motmRating = report.userRating
    }
  }
  user.morale = clamp(user.morale + outcome.moraleDelta, 0, 100)
  user.confidence = clamp(user.confidence + (outcome.success ? 1 : -1), 0, 100)
}

function adjustMatchRelationships(world: WorldState, outcome: AppliedOutcome): void {
  adjustRelationship(getRelationshipByRole(world, 'coach'), outcome.coachDelta)
  if (outcome.goal || outcome.assist) {
    adjustRelationship(getRelationshipByRole(world, 'media'), outcome.goal ? 1.5 : 0.8)
    adjustRelationship(getRelationshipByRole(world, 'fan'), outcome.goal ? 1.2 : 0.6)
  }
}

function outcomeEventType(moment: KeyMoment, outcome: AppliedOutcome): 'goal' | 'assist' | 'save' | 'chance' {
  if (outcome.goal) return 'goal'
  if (outcome.assist) return 'assist'
  return moment.kind === 'save' ? 'save' : 'chance'
}

function appendMomentEvent(
  report: MatchReport,
  moment: KeyMoment,
  outcome: AppliedOutcome,
  side: MatchSide,
): void {
  report.events.push({
    minute: moment.minute,
    type: outcomeEventType(moment, outcome),
    side,
    text: moment.outcome?.textZh ?? '',
    isUser: true,
  })
  report.events.sort((a, b) => a.minute - b.minute)
}

function appendTimeline(
  world: WorldState,
  report: MatchReport,
  moment: KeyMoment,
  playerName: string,
  outcome: AppliedOutcome,
): void {
  appendMomentEvent(report, moment, outcome, userSideOf(report, world))
  if (outcome.goal || outcome.assist) {
    refreshMatchNews(world, report, playerName)
    refreshScoreTimeline(report)
  }
}

interface PreparedMoment {
  report: MatchReport
  moment: KeyMoment
  choice: KeyMomentOption
  user: Player
}

function needAdvance(report: MatchReport, pending: KeyMoment) {
  return report.status === 'live' && pending.minute > report.currentMinute
}

function prepareMoment(world: WorldState, momentId: string, optionId: string): PreparedMoment | null {
  const report = world.lastMatch
  if (!report) return null
  if (optionId.startsWith('relay:') && !relayPartner(world, report, optionId)) return null
  if (optionId.startsWith('duo:') && !duoScorer(world, report, optionId)) return null
  const pending = findPendingOption(report, momentId, optionId)
  if (!pending) return null
  const user = world.players[world.playerId]
  if (!user || (optionId.endsWith('!') && user.fitness < 4)) return null

  // 批量自动结算时回合分钟可能还没播到；先推进到该分钟再写结果，保证该分钟按
  // “暂停分钟”计入控球，与实时播放路径一致，否则同一 seed 的终场统计会差一分钟。
  if (needAdvance(report, pending.moment)) {
    advanceLiveMatch(world)
    if (pending.moment.minute !== report.currentMinute) return null
  }
  return { report, moment: pending.moment, choice: pending.choice, user }
}

interface MomentSettlement {
  world: WorldState
  report: MatchReport
  moment: KeyMoment
  user: Player
  outcome: AppliedOutcome
}

function settleLiveMoment(settlement: MomentSettlement, options: ResolveKeyMomentOptions): MatchReport {
  const { world, report, moment, user, outcome } = settlement
  if (outcome.goal || outcome.assist) {
    applyLiveKeyMomentOutcome(world, report, moment.minute, moment.outcome!)
  }
  if (!moment.sequence?.length && moment.id.includes(':lanes:')) {
    countShot(report, moment, userSideOf(report,world), outcome.success)
  }
  finishShot(world, report, moment)
  applyLivePlayerEffects(user, outcome)
  adjustMatchRelationships(world, outcome)
  appendMomentEvent(report, moment, outcome, userSideOf(report, world))
  if (options.advance !== false) advanceLiveMatch(world)
  return report
}

function settleFinalMoment(settlement: MomentSettlement): MatchReport {
  const { world, report, moment, user, outcome } = settlement
  if (outcome.goal || outcome.assist) {
    applyScoreEffects(world, report, moment, user, outcome)
  }
  applyPlayerEffects(report, user, outcome)
  adjustMatchRelationships(world, outcome)
  appendTimeline(world, report, moment, displayName(user), outcome)
  return report
}

export interface ResolveKeyMomentOptions {
  directed?: boolean
  advance?: boolean
}

function markInput(w: WorldState, m: KeyMoment, options: ResolveKeyMomentOptions) {
  if (options.directed && w.office?.pitch?.trial) m.directed = true
}

export function resolveKeyMoment(
  world: WorldState,
  momentId: string,
  optionId: string,
  options: ResolveKeyMomentOptions = {},
): MatchReport | null {
  const prepared = prepareMoment(world, momentId, optionId)
  if (!prepared) return null
  const { report, moment, choice, user } = prepared
  markInput(world, moment, options)
  const play = advanceSequence(report, moment, choice, userSideOf(report, world))
  settleSpirit(report, moment, user, !!play)
  if (moment.sequence?.length && world.fixtures[report.fixtureId]) world.fixtures[report.fixtureId].report = report
  if (!play) return report
  const outcome = evaluateOption(play.roll, choice)
  moment.outcome = {
    optionId,
    ...outcome,
    textZh: play.text ? displayName(user) + '：' + play.text : outcomeText(moment, choice, outcome.success, displayName(user)),
  }
  if (choice.signature) recordSignature(world, report, moment)
  const settlement = { world, report, moment, user, outcome }
  describeCombination(settlement, optionId)
  return report.status === 'live'
    ? settleLiveMoment(settlement, options)
    : settleFinalMoment(settlement)
}

export function autoResolveKeyMoments(world: WorldState): MatchReport | null {
  const report = world.lastMatch
  if (!report) return null
  if (report.status === 'live') advanceLiveMatch(world)
  for (let guard = 0; guard < 100; guard++) {
    const moment = report.keyMoments?.find(m => !m.outcome)
    if (!moment) return report
    for (let i = 0; !moment.outcome && i < 4; i += 1) {
      const id = automaticAction(moment)
      if (!id || !resolveKeyMoment(world, moment.id, id)) return null
    }
  }
  return report
}

export function finalizeMatchday(world: WorldState): MatchReport | null {
  const report = world.lastMatch
  if (!report) return null
  if (report.status === 'live') {
    if (hasPendingKeyMoments(world)) return null
    advanceLiveMatch(world)
    return finalizeLiveMatch(world)
  }

  const moments = report.keyMoments ?? []
  if (moments.some((moment) => !moment.outcome)) return null
  const user = world.players[world.playerId]
  if (!user) return report
  const outcomes = moments.map((moment) => moment.outcome).filter((outcome) => Boolean(outcome))
  report.mediaReaction = buildMediaReaction(
    report,
    displayName(user),
    outcomes.filter((outcome) => outcome?.success).length,
    outcomes.length,
    report.homeId === world.clubId,
  )
  refreshMatchNews(world, report, displayName(user))
  refreshScoreTimeline(report)
  return report
}

function describeCombination({ world, report, moment, user, outcome }: MomentSettlement, optionId: string) {
  const relay = relayPartner(world, report, optionId)
  if (relay) moment.outcome!.textZh = displayName(relay) + (outcome.success ? '背身回做，你交叉跑位破门！' : '尝试回做，球被断下。')
  const partner = duoScorer(world, report, optionId)
  if (partner) {
    moment.outcome!.textZh = outcome.success
      ? displayName(user) + '送出直塞，' + displayName(partner) + '破门！两人击掌完成双人庆祝。'
      : displayName(partner) + '前插，传球被后卫拦截。'
  }
}
