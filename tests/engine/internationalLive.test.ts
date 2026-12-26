import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { playDay, resolveKeyMoment } from '../../src/engine'
import { startUserMatch } from '../../src/engine/liveMatch'
import { readyWorld } from '../fixtures/matchday'
import type { WorldState } from '../../src/domain'

function playAndResume(w: WorldState) {
  const before = structuredClone(w.players[w.playerId].seasonStats)
  const count = Object.keys(w.players).length
  const auto = structuredClone(w)
  playDay(auto, { autoResolve: true })
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(w.day).toBe(3)
  const report = w.lastMatch!
  const key = report.keyMoments![0]
  resolveKeyMoment(w, key.id, key.defaultOptionId)
  const resumed = importWorld(exportWorld(w))
  expect(resumed.lastMatch?.keyMoments?.[0].outcome).toEqual(key.outcome)
  expect(resumed.lastMatch?.currentMinute).toBe(report.currentMinute)
  playDay(resumed, { autoResolve: true })
  expect(resumed.day).toBe(4)
  expect(resumed.lastMatch).toEqual(auto.lastMatch)
  expect(resumed.international).toEqual(auto.international)
  expect(resumed.players[w.playerId].seasonStats).toEqual(before)
  expect(Object.keys(resumed.clubs)).toHaveLength(40)
  expect(Object.keys(resumed.players)).toHaveLength(count)
  expect(importWorld(exportWorld(resumed))).toEqual(resumed)
  return resumed
}

it('国家队比赛使用征召名单，直播恢复与跳过得到相同独立成绩', () => {
  const w = readyWorld(42)
  w.week = 6
  w.day = 3
  const settled = playAndResume(w)
  const report = settled.lastMatch!
  expect(report.homeName).toContain('中国')
  expect(report.awayName).not.toContain('中国')
  expect(settled.international!.matches[0]).toMatchObject({ tier: 'U17', scored: report.homeGoals,
    goals: report.userGoals, assists: report.userAssists, minutes: report.userMinutes })
  playDay(settled, { autoResolve: true })
  expect(settled.international!.matches).toHaveLength(1)
})

it('洲际小组赛完成前不登记比分，结算后写回唯一战报', () => {
  const w = readyWorld(42)
  const top = Object.keys(w.clubs).filter(id => id !== w.clubId).slice(0, 3)
  w.international!.qualified = [w.clubId, ...top]
  playDay(w, { autoResolve: true })
  w.week = 3
  w.day = 3
  const settled = playAndResume(w)
  expect(w.international?.cup?.games).toHaveLength(7)
  const cup = settled.international!.cup!
  expect(cup.games).toHaveLength(8)
  const mine = cup.games.find(g => [g.home, g.away].includes(w.clubId))
  expect(mine).toMatchObject({ a: settled.lastMatch!.homeGoals, b: settled.lastMatch!.awayGoals,
    goals: settled.lastMatch!.userGoals, minutes: settled.lastMatch!.userMinutes })
})

it('旧版联赛直播在升级后保留比赛进度，不能误算作国际比赛', () => {
  const w = readyWorld(43)
  const f = Object.values(w.fixtures).find(x => x.week === 1 && [x.homeId, x.awayId].includes(w.clubId))!
  startUserMatch(w, f)
  w.version = 20
  const upgraded = importWorld(exportWorld(w))
  expect(upgraded.version).toBeGreaterThan(20)
  expect(upgraded.lastMatch).toEqual(w.lastMatch)
})
