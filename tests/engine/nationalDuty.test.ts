import { expect, it } from 'vitest'
import { playDay } from '../../src/engine'
import { importWorld, exportWorld } from '../../src/db'
import { selectionScore } from '../../src/engine/nationalDuty'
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

it('低体能不生成名单，首度征召后人才池跨窗口和读档稳定，赛后有疲劳', () => {
  const w = readyWorld(42)
  w.week = 6
  w.day = 3
  const p = w.players[w.playerId]
  p.fitness = 35
  playDay(w, { autoResolve: true })
  expect(w.international?.pool).toBeUndefined()
  w.week = 12
  w.day = 3
  p.age = 18
  p.fitness = 100
  playDay(w, { autoResolve: true })
  expect(p.fitness).toBeLessThan(100)
  const pool = w.international?.pool
  expect(pool?.players).toHaveLength(23)
  expect(pool?.players.every(x => x.age >= 18 && x.age <= 19)).toBe(true)
  expect(w.news.filter(n => n.title.includes('U19 征召'))).toHaveLength(1)
  const loaded = importWorld(exportWorld(w))
  loaded.week = 23
  loaded.day = 3
  loaded.players[w.playerId].injury = null
  playDay(loaded, { autoResolve: false })
  expect(loaded.international?.pool).toEqual(pool)
  const squad = loaded.international!.live!.squad!
  expect(squad).toHaveLength(19)
  expect(squad.every(id => id === w.playerId || pool!.players.some(x => x.id === id))).toBe(true)
  playDay(loaded, { autoResolve: true })
  expect(loaded.international?.matches).toHaveLength(2)
  expect(squad.filter(id => id !== w.playerId).every(id => !loaded.players[id])).toBe(true)
})

it('同一窗口评分可复现，联赛层级和声望参与选拔，低能力球员不入选', () => {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  w.week = 6
  w.day = 3
  const base = selectionScore(w, 80)
  expect(selectionScore(structuredClone(w), 80)).toBe(base)
  p.reputation.national += 20
  const next = selectionScore(w, 80)
  expect(next).toBeGreaterThan(base)
  w.clubs[w.clubId].tier = 1
  expect(selectionScore(w, 80)).toBeGreaterThan(next)
  for (const key of Object.keys(p.attributes) as (keyof typeof p.attributes)[]) p.attributes[key] = 10
  playDay(w, { autoResolve: true })
  expect(w.international?.pool).toBeUndefined()
  expect(w.international?.matches).toEqual([])
})

it('国际赛伤退进入生涯伤病，出场分钟归属国家队，次年转成年队重新选拔', () => {
  const w = readyWorld(42)
  w.seed = 30
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: true })
  const p = w.players[w.playerId]
  expect(p.injury!.daysLeft).toBeGreaterThan(0)
  expect(w.international!.matches[0].minutes).toBeLessThan(90)
  expect(p.seasonStats.minutes).toBe(0)
  const old = w.international!.pool!
  w.season++
  w.day = 3
  p.injury = null
  p.fitness = 100
  p.age = 22
  playDay(w, { autoResolve: true })
  expect(w.international!.pool!.season).toBe(old.season + 1)
  expect(w.international!.pool!.tier).toBe('成年队')
  expect(w.international!.matches.map(m => m.tier)).toEqual(['成年队', 'U17'])
})
