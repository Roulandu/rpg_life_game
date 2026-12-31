import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction } from '../../src/engine/office'
import { clearFreeMarket, exchange } from '../../src/engine/freeAgents'
import { recordRivalMatch, rivalHonors } from '../../src/engine/rival'
import { startUserMatch } from '../../src/engine/liveMatch'
import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'
import { playDay } from '../../src/engine'
import { endSeason } from '../../src/engine/season'
import { foreignOffers, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

it('玩家出国后宿敌在原联赛独立成长，换季和读档不丢身份', () => {
  const w = readyWorld(1)
  const rival = w.office!.rival!
  expect(rival).toBeDefined()
  const before = structuredClone(w.players[rival.id])
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  const saved = importWorld(exportWorld(w))
  endSeason(saved)
  const current = importWorld(exportWorld(saved))
  expect(current.office!.rival!.id).toBe(rival.id)
  const person = current.departed!.ENG.players[rival.id]
  expect(person.nameZh).toBe(before.nameZh)
  expect(person.age).toBe(before.age + 1)
  expect(person.attributes).not.toEqual(before.attributes)
})

it('退役后留在历史名册和个人档案，现役球队由青训补位', () => {
  const w = readyWorld()
  const rival = w.office!.rival!
  expect(rival).toBeDefined()
  const player = w.players[rival.id]
  player.age = 39
  player.birthYear = w.season - 39
  const season = w.season
  endSeason(w)
  expect(w.retiredPlayers![rival.id]).toMatchObject({ season, name: player.nameZh })
  expect(w.players[rival.id]).toBeUndefined()
  expect(w.office!.rival!.retired).toBe(season)
  expect(importWorld(exportWorld(w)).office!.rival).toEqual(w.office!.rival)
})

function setup() {
  const w = readyWorld(42)
  const r = w.office!.rival!
  const p = w.players[r.id]
  for (const k of Object.keys(p.attributes) as (keyof typeof p.attributes)[]) p.attributes[k] = 94
  const same = w.clubs[w.clubId].squadIds.map(id => w.players[id]).find(x => x.position === p.position && !x.isUser)!
  const f = Object.values(w.fixtures).find(f =>
    [f.awayId, f.homeId].includes(p.clubId) && [f.awayId, f.homeId].includes(w.clubId))!
  return { w, r, p, same, f }
}

it('赛前约战只接受一次，未出场不结算，同场后只触发一次结果', () => {
  const { w, r, f } = setup()
  expect(careerAction(w, { type: 'rivalChallenge' })).toBeTruthy()
  expect(careerAction(w, { type: 'rivalChallenge' })).toBeNull()
  const report = startUserMatch(w, f)
  recordRivalMatch(w, { ...report, status: 'final', userPlayed: false })
  expect(r.challenge).toBe(true)
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  recordRivalMatch(w, report)
  expect(r.wins + r.draws + r.losses).toBe(1)
  expect(r.challenge).toBeUndefined()
  expect(r.meetings).toHaveLength(1)
  expect(r.meetings[0]).toMatch(/挑战/)
  expect(importWorld(exportWorld(w)).office!.rival).toEqual(r)
})

it('同位置球员真实交换后可以成为队友，双方出场才计并肩', () => {
  const { w, r, p, same, f } = setup()
  expect(exchange(w, same, p, 100)).toBe(true)
  expect(r.transfers[0]).toContain(w.clubs[w.clubId].nameZh)
  const report = startUserMatch(w, f)
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  expect(report.userPlayed).toBe(true)
  expect(r.together).toBe(1)
  expect(r.wins + r.losses + r.draws).toBe(0)
})

it('国家队临时投影可并肩，清理访客不删俱乐部本人，档案保持稳定编号', () => {
  const { w, r, p } = setup()
  w.players[w.playerId].age = p.age
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: false })
  const source = w.international!.pool!.players.find(c => c.sourceId === r.id)!
  expect(source.nameZh).toBe(r.name)
  expect(source.id).not.toBe(r.id)
  const restored = importWorld(exportWorld(w))
  playDay(restored, { autoResolve: true })
  expect(restored.office!.rival!.national).toBe(1)
  expect(restored.players[source.id]).toBeUndefined()
  expect(restored.players[r.id].contract).toEqual(p.contract)
})

it('按真实射手榜授予金靴，到期自行转会不重复注册', () => {
  const { w, r, p } = setup()
  p.seasonStats.goals = 20
  rivalHonors(w)
  rivalHonors(w)
  expect(r.honors).toHaveLength(1)
  expect(r.honors[0]).toContain('金靴')
  const old = p.clubId
  p.contract.endSeason = w.season
  const other = Object.values(w.players).find(x => x.position === p.position && !x.isUser &&
    w.clubs[x.clubId].reputation > w.clubs[old].reputation)!
  other.contract.endSeason = w.season
  clearFreeMarket(w)
  expect(p.clubId).toBe(old)
  expect(r.transfers).toHaveLength(0)
  other.contract.wageWeekly = p.contract.wageWeekly
  clearFreeMarket(w)
  expect(p.clubId).not.toBe(old)
  expect(r.transfers).toHaveLength(1)
  expect(w.clubs[old].squadIds).not.toContain(p.id)
  expect(w.clubs[p.clubId].squadIds).toContain(p.id)
})

it.each(['rematch', 'peace', 'decline'] as const)('只在直接败战后允许一次回应 %s', reply => {
  const { w, r, f, p } = setup()
  const action = { type: 'rivalReply', reply } as const
  expect(careerAction(w, action)).toBeNull()
  const report = startUserMatch(w, f)
  autoResolveKeyMoments(w)
  report.homeGoals = f.homeId === w.clubId ? 0 : 15
  report.awayGoals = 15 - report.homeGoals
  finalizeMatchday(w)
  expect(r.losses).toBe(1)
  expect(careerAction(w, action)).toBeTruthy()
  expect(careerAction(w, action)).toBeNull()
  expect(r.arc?.state).toBe(reply)
  const next = Object.values(w.fixtures).find(x => x.id !== f.id &&
    [x.awayId, x.homeId].includes(p.clubId) && [x.awayId, x.homeId].includes(w.clubId))!
  const second = startUserMatch(w, next)
  autoResolveKeyMoments(w)
  second.homeGoals = next.homeId === w.clubId ? 15 : 0
  second.awayGoals = 15 - second.homeGoals
  finalizeMatchday(w)
  recordRivalMatch(w, report)
  expect(r.losses).toBe(1)
  expect(r.wins).toBe(1)
  expect(r.arc?.state).toBe(reply === 'rematch' ? 'avenged' : reply)
  expect(r.arc?.seen).toEqual([f.id, next.id])
})
