import {recentCorner} from './returnPattern'
import {previousFilm} from './previousFilm'
import { preparePlan } from './pitchStory'
import { startTrial } from './retraining'
import { prepareDefense } from './scouting'
import { duoScorer, offerCombination, relayPartner } from './partnership'
import { applyBehavior } from './behavior'
import { passLane,filmRead,lastCorner, parseTouch, finalBall, passReceiver, playStyle, duelProfile, talentChoices, displayName, openSequences, userEntryMinuteOf } from '../domain'
import type { Fixture, KeyMomentOutcome, MatchReport, MatchSide, WorldState } from '../domain'
import { createRng } from '../lib'
import { generateKeyMoments } from './keyMomentGen'
import { advanceLiveMinute } from './liveMinute'
import { goalState } from './liveSpell'
import { pickScorer } from './matchGoals'
import { resolveOpponents } from './matchOpponent'
import { computeAttendance, createLiveReport, recordGoal } from './matchReport'
import { prepareUserFixture } from './liveSetup'
import { staffFactorsOf } from './staff'

function previousMoments(world: WorldState) {
  const report=previousFilm(world)
  const moments=report?.keyMoments
  return {previousAttack:recentCorner(world,report),film:filmRead(report),study:lastCorner(report),previousSaves:moments?.filter(m=>m.kind==='save'),defendPlan:!!world.office?.pitch?.route,previousSave:moments?.find(m=>m.kind==='save'),previousKinds:moments?.map(m=>m.kind)}
}

export function startUserMatch(world: WorldState, fixture: Fixture): MatchReport {
  if (fixture.report?.status === 'live') {
    world.lastMatch = fixture.report
    fastForwardToAppearance(world, fixture.report)
    return fixture.report
  }
  startTrial(world, fixture)
  const setup = prepareUserFixture(world, fixture)
  const rng = createRng(world.seed, 'keymoments', fixture.id)
  // 关键回合的概率要在生成时就锁死对手：roll 已经预抽，结算阶段不允许再改算法。
  const opponents = resolveOpponents(world, {
    homeId: fixture.homeId,
    awayId: fixture.awayId,
    lineups: setup.lineups,
  })
  const keyMoments = setup.userPlayed
    ? generateKeyMoments({
        player: setup.user,
        ...previousMoments(world),
        international:fixture.id.startsWith('national:'),
        rng,
        minutes: setup.userMinutes,
        isHome: setup.isHome,
        startMinute: userEntryMinuteOf(setup),
        opponents,
        signature: world.office?.signature?.design,
        psychBonus: staffFactorsOf(world).psychBonus,
      })
    : []
  const attendance = computeAttendance(setup.homeClub, rng)
  const report = createLiveReport(fixture, setup, keyMoments, attendance)

  applyBehavior(world, report)
  offerCombination(world, report)
  prepareDefense(world, report)
  openSequences(report)
  const gift = world.office?.gift ?? talentChoices(world.seed)[0]
  const style = playStyle(world)
  for (const m of keyMoments) {
    const duel = duelProfile(setup.user, gift, opponents?.marker, opponents?.keeper)
    duel.field.style = style
    m.duel = duel
  }
  preparePlan(world, report)
  fixture.status = 'live'
  fixture.homeGoals = 0
  fixture.awayGoals = 0
  fixture.report = report
  world.lastMatch = report
  fastForwardToAppearance(world, report)
  return report
}

/**
 * 替补场次不该从 0 分钟空转到登场分钟。快进必须走玩家手点用的同一个
 * advanceLiveMinute，否则「逐分钟播到 70'」和「刷新后重放到 70'」会产出两场比赛。
 */
function fastForwardToAppearance(world: WorldState, report: MatchReport): void {
  if (!report.userPlayed || report.userStarted) return
  const entry = userEntryMinuteOf(report)
  let guard = 0
  while (report.currentMinute < entry && guard < 90) {
    const result = advanceLiveMinute(world)
    if (!result || result.paused || result.finished) break
    guard += 1
  }
}

export function advanceLiveMatch(world: WorldState): MatchReport | null {
  const report = world.lastMatch
  if (!report) return null
  if (report.status === 'final') return report

  let guard = 0
  while (report.currentMinute < 90 && guard < 200) {
    const result = advanceLiveMinute(world)
    if (!result || result.paused) break
    guard += 1
  }
  return report
}

function receiverSide(m:NonNullable<MatchReport['keyMoments']>[number],id:string){
  const aim=parseTouch(id)
  if(aim && !m.sequence?.length && m.options.some(o=>o.id===id.split('@')[0] && o.assistOnSuccess))return aim.x>=50
  if(finalBall(m,id))return !!aim && m.id.includes(':wing:') && (aim.x>50)!==passLane(m,id,aim.timing).swapped
}

function recipient(w:WorldState,r:MatchReport,side:MatchSide,minute:number) {
  const m=r.keyMoments?.find(k=>k.minute===minute && k.outcome?.assist)
  if (!m) return
  const right=receiverSide(m,m.outcome!.optionId)
  if(right===undefined)return
  const target=passReceiver(r,side,w.office?.pitch?.partner,right)
  return target && w.players[target.id]
}

export function applyLiveKeyMomentOutcome(
  world: WorldState,
  report: MatchReport,
  momentMinute: number,
  outcome: KeyMomentOutcome,
): void {
  const fixture = world.fixtures[report.fixtureId]
  const user = world.players[world.playerId]
  if (!fixture || !user) return
  const side: MatchSide = report.homeId === world.clubId ? 'home' : 'away'

  if (outcome.goal) {
    const partner = relayPartner(world, report, outcome.optionId)
    recordGoal(report, fixture, {
      minute: momentMinute,
      side,
      ...(partner && { assistId: partner.id, assistName: displayName(partner) }),
      scorerId: user.id,
      scorerName: displayName(user),
      isUser: true,
      fromKeyMoment: true,
    })
    report.liveState = goalState(side)
    return
  }
  if (!outcome.assist) return

  const club = side === 'home' ? world.clubs[report.homeId] : world.clubs[report.awayId]
  if (!club) return
  const rng = createRng(world.seed, 'moment-assist', report.fixtureId, momentMinute)
  const scorer = recipient(world,report,side,momentMinute) ?? duoScorer(world, report, outcome.optionId) ?? pickScorer({
    world,
    club,
    rng,
    userClubId: world.clubId,
    minute: momentMinute,
    userEntryMinute: 0,
    userPlayed: false,
  })
  recordGoal(report, fixture, {
    minute: momentMinute,
    side,
    scorerId: scorer.id,
    scorerName: displayName(scorer),
    assistId: user.id,
    assistName: displayName(user),
    isUser: false,
    isUserAssist: true,
    fromKeyMoment: true,
  })
  report.liveState = goalState(side)
}

export function userSideOf(report: MatchReport, world: WorldState): MatchSide {
  return report.homeId === world.clubId ? 'home' : 'away'
}
