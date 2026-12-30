import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { careerAction, foreignOffers, playDay, signAbroad } from '../../src/engine'
import { offerSwap } from '../../src/engine/souvenirs'
import { advanceWeek, startWeek } from '../../src/engine/turn'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld, PLAN } from '../fixtures/matchday'

it('终场只可选出场对手，重复、错误身份、过期与直播请求均无效，转会后不丢收藏', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  const s = w.office!.souvenirs!
  const { game, options } = s.offer!
  expect(options.map(p => p.id)).toEqual(w.lastMatch!.lineups!.away.map(p => p.id))
  const action = { type: 'swapShirt', game: game.id, id: options[0].id } as const
  expect(careerAction(w, { ...action, game: 'wrong' })).toBeNull()
  expect(careerAction(w, { ...action, id: w.playerId })).toBeNull()
  expect(careerAction(startWeek(structuredClone(w), PLAN).world, action)).toBeNull()
  expect(careerAction(w, action)).toContain(options[0].name)
  expect(careerAction(w, action)).toBeNull()
  expect(s.offer).toBeUndefined()
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(importWorld(exportWorld(w)).office!.souvenirs!.shirts).toEqual([{ game, player: options[0] }])
})

it('国家队终场清理临时名单，仍可读档交换并在换季后保留', () => {
  const w = readyWorld(42)
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: true })
  const { game, options } = w.office!.souvenirs!.offer!
  expect(game.stage).toContain('U17')
  expect(w.players[options[0].id]).toBeUndefined()
  const next = importWorld(exportWorld(w))
  next.season++
  next.lastMatch = null
  expect(careerAction(next, { type: 'swapShirt', game: game.id, id: options[0].id })).toBeTruthy()
  expect(next.office!.souvenirs!.shirts[0].game.season).toBe(w.season)
})

it('未出场及零分钟终场清理上场机会', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  expect(w.office!.souvenirs!.offer).toBeDefined()
  offerSwap(w, { ...w.lastMatch!, userMinutes: 0 })
  expect(w.office!.souvenirs!.offer).toBeUndefined()
  offerSwap(w, { ...w.lastMatch!, userPlayed: false })
  expect(w.office!.souvenirs!.offer).toBeUndefined()
})

it('提前演算未来轮次不产生可交换的对手', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  offerSwap(w, { ...w.lastMatch!, week: w.week + 2 })
  expect(w.office!.souvenirs!.offer).toBeUndefined()
})

it('已收藏球衣的场次从终场档恢复后也不再发第二件', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  const { game, options } = w.office!.souvenirs!.offer!
  const selected = options.at(-1)!
  expect(careerAction(w, { type: 'swapShirt', game: game.id, id: selected.id })).toContain(selected.name)
  const restored = importWorld(exportWorld(w))
  offerSwap(restored, restored.lastMatch!)
  expect(restored.office!.souvenirs!.offer).toBeUndefined()
  expect(restored.office!.souvenirs!.shirts).toHaveLength(1)
})
