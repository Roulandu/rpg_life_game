import { describe, expect, it } from 'vitest'
import type { MatchReport, WorldState } from '../../src/domain/types'
import { advanceLiveMatch, startUserMatch } from '../../src/engine/liveMatch'
import { advanceLiveMinute } from '../../src/engine/liveMinute'
import { autoResolveKeyMoments, finalizeMatchday, resolveKeyMoment } from '../../src/engine/keyMoments'
import { startWeek, completeWeek } from '../../src/engine/turn'
import { playDay } from '../../src/engine/day'
import { PLAN, readyWorld } from '../fixtures/matchday'

/** 逐分钟手点观看一场：到点暂停就选默认选项，直到 90 分钟后终场。 */
function watchMatchMinuteByMinute(world: WorldState): MatchReport {
  const report = world.lastMatch!
  let guard = 0
  while (report.currentMinute < 90 && guard < 400) {
    const result = advanceLiveMinute(world)
    guard += 1
    if (!result) break
    if (result.paused) {
      const pending = (report.keyMoments ?? []).find((moment) => !moment.outcome)
      expect(pending, `第 ${report.currentMinute} 分钟暂停却没有待处理回合`).toBeDefined()
      resolveKeyMoment(world, pending!.id, pending!.defaultOptionId, { advance: false })
      continue
    }
    if (result.finished) break
  }
  autoResolveKeyMoments(world)
  const final = finalizeMatchday(world)
  expect(final).not.toBeNull()
  return final!
}

function advanceToUserMatch(world: WorldState): WorldState {
  let current = world
  for (let index = 0; index < 10; index += 1) {
    const result = startWeek(current, PLAN)
    current = result.world
    if (result.live && result.match?.userPlayed) return current
  }
  throw new Error('十周内没有可结算的主角比赛')
}

function playWatchedMatch(seed: number): { world: WorldState; report: MatchReport } {
  const world = advanceToUserMatch(readyWorld(seed))
  return { world, report: watchMatchMinuteByMinute(world) }
}

function playAutoMatch(seed: number): { world: WorldState; report: MatchReport } {
  const world = advanceToUserMatch(readyWorld(seed))
  advanceLiveMatch(world)
  autoResolveKeyMoments(world)
  const final = finalizeMatchday(world)
  expect(final).not.toBeNull()
  return { world, report: final! }
}

function expectGoalLinesMatchGoals(report: MatchReport): void {
  const scoredLines = report.events.filter(
    (event) => event.type === 'goal' && event.text.includes('破门'),
  )
  expect(scoredLines.length, `进球列表 ${report.goals.length} 与破门播报 ${scoredLines.length} 不一致`)
    .toBe(report.goals.length)
  for (const goal of report.goals) {
    const lines = scoredLines.filter(
      (event) => event.minute === goal.minute && event.side === goal.side,
    )
    expect(lines, `第 ${goal.minute} 分钟 ${goal.side} 的进球应当恰有一行播报`).toHaveLength(1)
    expect(lines[0]!.text).toContain(goal.scorerName)
    expect(lines[0]!.isUser).toBe(Boolean(goal.isUser || goal.isUserAssist))
  }
}

function expectTimelineOrder(report: MatchReport): void {
  for (let index = 1; index < report.events.length; index += 1) {
    expect(report.events[index]!.minute, '时间线必须按分钟递增').toBeGreaterThanOrEqual(
      report.events[index - 1]!.minute,
    )
  }
  for (const event of report.events) {
    expect(event.minute).toBeGreaterThanOrEqual(0)
    expect(event.minute).toBeLessThanOrEqual(90)
  }
}

function expectNoDuplicateLines(report: MatchReport): void {
  const seen = new Set<string>()
  for (const event of report.events) {
    const key = `${event.minute}|${event.text}`
    expect(seen.has(key), `同分钟重复文案：第 ${event.minute} 分钟「${event.text}」`).toBe(false)
    seen.add(key)
  }
}

function expectScoreConsistency(world: WorldState, report: MatchReport): void {
  const homeGoals = report.goals.filter((goal) => goal.side === 'home').length
  const awayGoals = report.goals.filter((goal) => goal.side === 'away').length
  expect(report.homeGoals).toBe(homeGoals)
  expect(report.awayGoals).toBe(awayGoals)
  const fulltime = report.events.filter((event) => event.type === 'fulltime')
  expect(fulltime).toHaveLength(1)
  expect(fulltime[0]!.text).toContain(`${report.homeGoals}-${report.awayGoals}`)
  const halftime = report.events.filter(
    (event) => event.type === 'info' && event.minute === 45,
  )
  expect(halftime.length).toBeLessThanOrEqual(1)
  if (report.halfTimeHomeGoals != null) {
    expect(halftime).toHaveLength(1)
    expect(halftime[0]!.text).toContain(
      `${report.halfTimeHomeGoals}-${report.halfTimeAwayGoals}`,
    )
  }
  const fixture = world.fixtures[report.fixtureId]
  if (fixture) {
    expect(fixture.homeGoals).toBe(report.homeGoals)
    expect(fixture.awayGoals).toBe(report.awayGoals)
  }
}

/** 进球人可归属到两队之一（国家队临时名单除外）时，阵营必须与进球方一致。 */
function expectGoalAttribution(world: WorldState, report: MatchReport): void {
  for (const goal of report.goals) {
    const goalEvent = report.events.find(
      (event) => event.type === 'goal' && event.minute === goal.minute && event.side === goal.side,
    )
    expect(goalEvent?.side).toBe(goal.side)
    const scorer = world.players[goal.scorerId]
    if (!scorer) continue
    const onEitherSide = scorer.clubId === report.homeId || scorer.clubId === report.awayId
    if (!onEitherSide && !scorer.isUser) continue
    const expectedClub = goal.side === 'home' ? report.homeId : report.awayId
    expect(scorer.clubId, `进球人 ${scorer.nameZh} 归属应与进球方一致`).toBe(expectedClub)
  }
}

function expectMomentAttribution(world: WorldState, report: MatchReport): void {
  const userSide = report.homeId === world.clubId ? 'home' : 'away'
  for (const moment of report.keyMoments ?? []) {
    if (!moment.outcome) continue
    if (!moment.outcome.goal && !moment.outcome.assist) continue
    const userEvents = report.events.filter(
      (event) => event.type === 'goal' && event.isUser && event.minute === moment.minute,
    )
    expect(userEvents.length, '关键回合进球不能缺主角行').toBeGreaterThanOrEqual(1)
    expect(userEvents.every((event) => event.side === userSide), '主角行阵营必须是用户方').toBe(true)
  }
}

function expectAttribution(world: WorldState, report: MatchReport): void {
  expectGoalAttribution(world, report)
  expectMomentAttribution(world, report)
}

function expectCleanFinalReport(world: WorldState, report: MatchReport): void {
  expect(report.status).toBe('final')
  expectNoDuplicateLines(report)
  expectTimelineOrder(report)
  expectGoalLinesMatchGoals(report)
  expectScoreConsistency(world, report)
  expectAttribution(world, report)
}

const WATCH_SEEDS = [2026, 2028, 2030, 2033, 2035, 2038, 2041, 2044, 2047, 2051]
const AUTO_SEEDS = [2026, 2027, 2029, 2033, 2036, 2039, 2042, 2045, 2049, 2052]

describe('X05 同分钟文案与时间线顺序', () => {
  it.each(WATCH_SEEDS)('手点观看的比赛（种子 %i）时间线干净且归属正确', (seed) => {
    const { world, report } = playWatchedMatch(seed)
    expectCleanFinalReport(world, report)
  })

  it.each(AUTO_SEEDS)('自动结算的比赛（种子 %i）时间线干净且归属正确', (seed) => {
    const { world, report } = playAutoMatch(seed)
    expectCleanFinalReport(world, report)
  })
})

describe('X05 新闻唯一与重放一致', () => {
  it('断线重看同一场不再产生第二条同分钟播报', () => {
    const world = advanceToUserMatch(readyWorld(2026))
    const live = world.lastMatch!
    const fixtureId = live.fixtureId
    advanceLiveMinute(world)
    const watchedSoFar = live.events.length

    const fixture = world.fixtures[fixtureId]!
    startUserMatch(world, fixture)
    const reopened = world.lastMatch!
    expect(reopened.fixtureId).toBe(fixtureId)
    expect(reopened.events.length).toBe(watchedSoFar)
    advanceLiveMatch(world)
    autoResolveKeyMoments(world)
    const report = finalizeMatchday(world)!
    expectCleanFinalReport(world, report)
  })

  it('重复刷新新闻只更新一条，不按分钟重发', () => {
    const { world, report } = playAutoMatch(2026)
    const before = world.news.filter((item) => item.id.startsWith('news:')).length
    const matchNews = world.news.filter((item) => item.id === `news:match:${report.fixtureId}`)
    expect(matchNews).toHaveLength(1)
    expect(matchNews[0]!.title).toContain(`${report.homeGoals}-${report.awayGoals}`)

    finalizeMatchday(world)
    const after = world.news.filter((item) => item.id.startsWith('news:')).length
    expect(after).toBe(before)
    const again = world.news.filter((item) => item.id === `news:match:${report.fixtureId}`)
    expect(again).toHaveLength(1)
  })

  it('整季扫掠后新闻 id 全仓唯一，无同题重发', () => {
    let world = readyWorld(2044)
    for (let week = 0; week < 26; week += 1) {
      world = completeWeek(world).world
      world = startWeek(world, PLAN).world
    }
    const ids = world.news.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    const matchIds = ids.filter((id) => id.startsWith('news:match:'))
    expect(new Set(matchIds).size).toBe(matchIds.length)
  })
})

describe('X05 重放与杯赛路径一致', () => {
  it('同一种子重放的进球列表逐条一致', () => {
    const goalsOf = (seed: number): string => {
      const world = advanceToUserMatch(readyWorld(seed))
      advanceLiveMatch(world)
      autoResolveKeyMoments(world)
      return JSON.stringify(finalizeMatchday(world)!.goals)
    }
    expect(goalsOf(2041)).toBe(goalsOf(2041))
  })

  it('杯赛开球路径同样通过时间线校验', () => {
    const world = readyWorld(42)
    playDay(world, { autoResolve: true })
    const cupFixtures = Object.values(world.fixtures)
      .filter((fixture) => fixture.competitionId === 'cup:ENG')
      .sort((a, b) => a.week - b.week)
    expect(cupFixtures.length).toBeGreaterThan(0)
    const cup = cupFixtures.find(
      (fixture) => fixture.homeId === world.clubId || fixture.awayId === world.clubId,
    ) ?? cupFixtures[0]!
    if (cup.homeId !== world.clubId && cup.awayId !== world.clubId) {
      cup.homeId = world.clubId
    }
    world.week = cup.week
    world.day = cup.day ?? 3
    const day = playDay(world, { autoResolve: false })
    expect(day.live).toBe(true)
    expect(world.lastMatch!.fixtureId).toBe(cup.id)

    watchMatchMinuteByMinute(world)
    expectCleanFinalReport(world, world.lastMatch!)
  })
})
