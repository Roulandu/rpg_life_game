import { expect, it } from 'vitest'
import { playDay } from '../../src/engine'
import { importWorld, exportWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it.each([[17, 'U17'], [18, 'U19'], [20, 'U21'], [24, '成年队']] as const)('年龄 %i 对应 %s 国际比赛，不增加联赛统计', (age, tier) => {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  p.age = age
  w.week = 6
  w.day = 3
  const before = structuredClone(p.seasonStats)
  const result = playDay(w, { autoResolve: true })
  expect(result.stopReason).toBe('milestone')
  expect(w.international?.matches[0]).toMatchObject({ tier, season: w.season, week: 6 })
  expect(w.international?.matches[0].minutes).toBeGreaterThan(0)
  expect(p.seasonStats).toEqual(before)
  expect(importWorld(exportWorld(w)).international).toEqual(w.international)
})

it('受伤时落选，国家队窗口与已有俱乐部比赛冲突时让路', () => {
  const w = readyWorld()
  w.week = 6
  w.day = 3
  w.players[w.playerId].injury = { kind: '扭伤', severity: 1, daysLeft: 6 }
  playDay(w, { autoResolve: true })
  expect(w.international?.matches).toEqual([])
  w.week = 12
  w.day = 3
  w.players[w.playerId].injury = null
  const game = Object.values(w.fixtures).find(f => f.week === 12 && [f.homeId, f.awayId].includes(w.clubId))!
  game.day = 3
  playDay(w, { autoResolve: true })
  expect(w.international?.matches).toEqual([])
})
