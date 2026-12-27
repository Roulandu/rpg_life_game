import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, foreignOffers, playDay, signAbroad } from '../../src/engine'
import { replenishSquads } from '../../src/engine/academy'
import { exchange } from '../../src/engine/freeAgents'
import { startWeek } from '../../src/engine/turn'
import { createLeaguesAndClubs } from '../../src/world'
import { PLAN, readyWorld } from '../fixtures/matchday'

it('空号注册后直播使用新号码，禁止越界、重选、比赛中改号和离队继承', () => {
  const w = readyWorld(1)
  const act = (number: number) => careerAction(w, { type: 'shirt', number })
  for (const n of [0, 1.5, NaN, 100, 1]) expect(act(n)).toBeNull()
  expect(act(99)).toContain('99 号')
  expect(act(76)).toBeNull()
  const live = startWeek(w, PLAN).world
  const { home, away } = live.lastMatch!.lineups!
  expect([...home, ...away].find(p => p.isUser)?.number).toBe(99)
  delete live.office!.shirts!.changed
  expect(careerAction(live, { type: 'shirt', number: 77 })).toBeNull()
  const offer = foreignOffers(w)[0]
  expect(signAbroad(w, offer.id, createLeaguesAndClubs(w.seed, offer.clubId))).toBeTruthy()
  expect(w.office!.shirts!.club).toBe(offer.clubId)
  expect(w.office!.shirts!.byId[w.playerId]).not.toBe(99)
  expect(act(76)).toBeTruthy()
  expect(importWorld(exportWorld(w)).office!.shirts!.byId[w.playerId]).toBe(76)
})

it('拒绝后本周不能反复游说，提升信任后交换双方原号码', () => {
  const w = readyWorld()
  const mate = Object.values(w.relationships).find(r => r.role === 'teammate')!
  const holder = mate.id.slice('rel:teammate:'.length)
  const reg = w.office!.shirts!
  const own = reg.byId[w.playerId]
  const number = reg.byId[holder]
  const offer = { type: 'shirt', number, holder } as const
  mate.trust = 0
  expect(careerAction(w, { ...offer, holder: 'other' })).toBeNull()
  expect(careerAction(w, offer)).toContain('拒绝')
  expect(reg.byId[holder]).toBe(number)
  mate.trust = 95
  expect(careerAction(w, offer)).toBeNull()
  w.week++
  expect(careerAction(w, offer)).toContain('交换')
  expect(reg.byId[holder]).toBe(own)
  expect(reg.byId[w.playerId]).toBe(number)
  expect(importWorld(exportWorld(w)).office!.shirts).toEqual(reg)
})

it('AI 同位置交易和青训补员仅更替空出的号码', () => {
  const w = readyWorld()
  const club = w.clubs[w.clubId]
  const out = w.players[club.squadIds[0]]
  const other = w.players['player:club:ENG:1:18:02']
  const reg = w.office!.shirts!.byId
  const n = reg[out.id]
  expect(exchange(w, out, other, 0)).toBe(true)
  expect(reg[other.id]).toBe(n)
  expect(reg[out.id]).toBeUndefined()
  other.age = 42
  replenishSquads(w)
  expect(reg[other.id]).toBeUndefined()
  expect(reg[club.squadIds[0]]).toBe(n)
  expect(new Set(Object.values(reg)).size).toBe(club.squadIds.length)
})

it('国家队征召使用独立号码且保留俱乐部注册，拒绝直播同队重号', () => {
  const w = readyWorld(42)
  expect(careerAction(w, { type: 'shirt', number: 99 })).toBeTruthy()
  w.week = 6
  w.day = 3
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  const home = w.lastMatch!.lineups!.home
  expect(home.find(p => p.isUser)!.number).not.toBe(99)
  expect(importWorld(exportWorld(w)).office!.shirts!.byId[w.playerId]).toBe(99)
  home[0].number = home[1].number
  expect(() => importWorld(exportWorld(w))).toThrow()
})
