import { expect, it } from 'vitest'
import { computeLeagueTable } from '../../src/domain'
import { advanceLiveMatch } from '../../src/engine/liveMatch'
import { resolveKeyMoment } from '../../src/engine/keyMoments'
import { settleCupDay } from '../../src/engine/domesticCup'
import { collectAwards } from '../../src/engine/seasonAwards'
import type { Fixture } from '../../src/domain'
import { playDay } from '../../src/engine'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('四十队单败淘汰，三十九场决出唯一冠军，联赛积分不受影响', () => {
  const world = readyWorld(42)
  while (world.week < 37) playDay(world, { autoResolve: true })
  const cup = Object.values(world.fixtures).filter(f => f.competitionId === 'cup:ENG')
  expect(cup).toHaveLength(39)
  verifyBracket(world, cup)
  expect(cup.every(f => f.status === 'played' && f.decider?.winnerId)).toBe(true)
  const losers = cup.map(f => f.homeId === f.decider!.winnerId ? f.awayId : f.homeId)
  expect(new Set(losers).size).toBe(39)
  expect(cup.filter(f => f.round === 6)).toHaveLength(1)
  expect(cup.some(f => f.decider?.penalties)).toBe(true)
  expect(cup.every(f => f.day === 3 && f.week % 5 !== 0)).toBe(true)
  const league = world.clubs[world.clubId].leagueId
  expect(computeLeagueTable(world, league).every(row => row.played === 36)).toBe(true)
  expect(importWorld(exportWorld(world))).toEqual(world)
}, 20000)

it('回归: 周三和周末两场可分别暂停，重载不重复结算', () => {
  let w = readyWorld(42)
  playDay(w, { autoResolve: true })
  const cup = Object.values(w.fixtures).find(f => f.competitionId === 'cup:ENG')!
  expect(cup).toBeDefined()
  const id = cup.homeId
  const previous = w.clubId
  for (const f of Object.values(w.fixtures).filter(f => f.competitionId === 'cup:ENG')) {
    if (f.homeId === previous) f.homeId = id
    if (f.awayId === previous) f.awayId = id
  }
  cup.homeId = previous
  w.week = cup.week
  w.day = 3
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  w = importWorld(exportWorld(w))
  playDay(w, { autoResolve: true })
  expect(w.day).toBe(4)
  expect(w.fixtures[cup.id].decider?.winnerId).toBeTruthy()
  while (w.day < 6) playDay(w, { autoResolve: false })
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(w.lastMatch?.fixtureId).not.toBe(cup.id)
  expect(w.finance.ledger.filter(line => line.type === 'wage')).toHaveLength(0)
})

function verifyBracket(w: ReturnType<typeof readyWorld>, cup: Fixture[]) {
  const eliminated = new Set<string>()
  for (const [index, count] of [8, 16, 8, 4, 2, 1].entries()) {
    const round = cup.filter(f => f.round === index + 1)
    expect(round).toHaveLength(count)
    expect(new Set(round.flatMap(f => [f.homeId, f.awayId])).size).toBe(count * 2)
    for (const f of round) {
      expect(eliminated.has(f.homeId) || eliminated.has(f.awayId)).toBe(false)
      if (index === 0) expect(w.clubs[f.homeId].tier + w.clubs[f.awayId].tier).toBe(4)
      if (!f.neutral) expect(w.clubs[f.homeId].tier).toBeGreaterThanOrEqual(w.clubs[f.awayId].tier)
      eliminated.add(f.decider!.winnerId === f.homeId ? f.awayId : f.homeId)
    }
  }
}

it('国内杯逐回合选择默认方案与直接跳过的战报、晋级和账本一致', () => {
  let w = readyWorld(42)
  w.weekPlan = { ...w.weekPlan, training: 'recovery', extra: 'rest' }
  let watched = 0
  while (w.week < 35) {
    const cup = Object.values(w.fixtures).find(f => f.competitionId === 'cup:ENG' &&
      f.week === w.week && f.day === w.day && [f.homeId, f.awayId].includes(w.clubId))
    if (!cup) {
      playDay(w, { autoResolve: true })
      continue
    }
    const skipped = structuredClone(w)
    playDay(skipped, { autoResolve: true })
    if (playDay(w, { autoResolve: false }).live) {
      w = importWorld(exportWorld(w))
      for (const moment of w.lastMatch!.keyMoments!) {
        advanceLiveMatch(w)
        resolveKeyMoment(w, moment.id, moment.defaultOptionId)
      }
      playDay(w, { autoResolve: true })
      watched++
    }
    expect(w.fixtures[cup.id].decider).toEqual(skipped.fixtures[cup.id].decider)
    expect(w.fixtures[cup.id].report).toEqual(skipped.fixtures[cup.id].report)
    expect(w.finance).toEqual(skipped.finance)
  }
  expect(watched).toBeGreaterThan(0)
}, 20000)

it('国内杯决赛胜者只领一次奖金、声望、新闻和赛季荣誉', () => {
  const w = readyWorld(42)
  const user = w.players[w.playerId]
  const id = 'cup:ENG:' + w.season + ':6:0'
  const awayId = Object.keys(w.clubs).find(key => key !== w.clubId)!
  w.day = 3
  w.week = 34
  w.fixtures[id] = {
    id, season: w.season, week: w.week, day: 3, round: 6, competitionId: 'cup:ENG',
    homeId: w.clubId, awayId, neutral: true, status: 'played', homeGoals: 2, awayGoals: 0,
  }
  w.finance.debt = 0
  const before = w.finance.balance
  user.reputation.national = 40
  settleCupDay(w)
  settleCupDay(w)
  expect(w.finance.balance - before).toBe(1500000)
  expect(w.finance.ledger.filter(row => row.label === '国内杯冠军奖金')).toHaveLength(1)
  expect(user.reputation.national).toBe(45)
  expect(w.news.filter(item => item.title === '国内杯冠军')).toHaveLength(1)
  expect(collectAwards(w, user, undefined, 4, 6).filter(a => a === '国内杯冠军')).toHaveLength(1)
})
