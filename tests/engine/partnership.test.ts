import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { selectLineup, type WorldState } from '../../src/domain'
import { careerAction, foreignOffers, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { applyDailyTraining } from '../../src/engine/training'
import { startUserMatch } from '../../src/engine/liveMatch'
import { autoResolveKeyMoments, finalizeMatchday, resolveKeyMoment } from '../../src/engine/keyMoments'
import { returnLoan } from '../../src/engine/transfers'
import { readyWorld } from '../fixtures/matchday'

function partners(w: WorldState) {
  return selectLineup(w.clubs[w.clubId], w.players, { forcePlayerId: w.playerId })
    .filter(p => !p.isUser && p.position !== 'GK')
}

function choose(w: WorldState, id: string) {
  return careerAction(w, { type: 'partner', id })
}

function game(w: WorldState) {
  const f = Object.values(w.fixtures).find(f => [f.homeId, f.awayId].includes(w.clubId))!
  return startUserMatch(w, f)
}

it('只能选择本队真实队友，伤病和恢复课暂停合练，同日换人不能重复累计', () => {
  const w = readyWorld()
  const [first, second] = partners(w)
  for (const id of [w.playerId, 'fake', w.office!.rival!.id]) expect(choose(w, id)).toBeNull()
  expect(choose(w, first.id)).toBeTruthy()
  expect(choose(w, first.id)).toBeNull()
  const duo = w.office!.duo!
  applyDailyTraining(w, 'recovery')
  first.injury = { daysLeft: 3, kind: '拉伤', severity: 1 }
  applyDailyTraining(w, 'technical')
  expect(duo.pairs[0].training).toBe(0)
  first.injury = null
  applyDailyTraining(w, 'technical')
  choose(w, second.id)
  applyDailyTraining(w, 'technical')
  expect(duo.pairs.map(p => p.training)).toEqual([1, 0])
  choose(w, first.id)
  const report = game(w)
  expect(choose(w, second.id)).toBeNull()
  expect(report.keyMoments!.flatMap(m => m.options).some(o => o.id.startsWith('duo:'))).toBe(false)
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  expect(duo.pairs[0].games).toBe(1)
})

it('专属配合读取真实阵容，进球、助攻、双人庆祝与读档后结算只记一次', () => {
  const world = readyWorld()
  const player = partners(world)[0]
  expect(choose(world, player.id)).toBeTruthy()
  world.office!.duo!.pairs[0].training = 10
  game(world)
  const w = importWorld(exportWorld(world))
  const report = w.lastMatch!
  const id = 'duo:' + player.id
  const m = report.keyMoments!.find(item => item.options.some(o => o.id === id))!
  for (const item of report.keyMoments!) {
    if (item.id === m.id) break
    resolveKeyMoment(w, item.id, item.defaultOptionId)
  }
  m.roll = 0
  const count = report.goals.length
  expect(resolveKeyMoment(w, m.id, id, { advance: false })).toBe(report)
  expect(report.goals).toHaveLength(count + 1)
  expect(report.goals.at(-1)).toMatchObject({ scorerId: player.id, assistId: w.playerId })
  expect(m.outcome?.textZh).toMatch(/双人庆祝/)
  expect(resolveKeyMoment(w, m.id, id)).toBeNull()
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  finalizeMatchday(w)
  const saved = importWorld(exportWorld(w))
  expect(saved.office!.duo!.pairs[0]).toMatchObject({ games: 1, links: 1 })
  expect(saved.players[player.id].seasonStats.goals).toBeGreaterThan(0)
})

it('跨国租借分离，回归时重逢且保留旧默契，不重复发消息', () => {
  const w = readyWorld(1)
  const id = partners(w)[0].id
  expect(choose(w, id)).toBeTruthy()
  applyDailyTraining(w, 'technical')
  const loan = foreignOffers(w)[0]
  expect(signAbroad(w, loan.loanId, createLeaguesAndClubs(w.seed, loan.clubId))).toBeTruthy()
  const saved = importWorld(exportWorld(w))
  const pair = saved.office!.duo!.pairs[0]
  expect(pair.apart).toBe(true)
  expect(returnLoan(saved)).toBeTruthy()
  expect(pair).toMatchObject({ id, training: 1, apart: false, reunions: 1 })
  expect(returnLoan(saved)).toBeNull()
  expect(saved.news.filter(n => n.title.includes('重逢'))).toHaveLength(1)
  expect(importWorld(exportWorld(saved)).office!.duo!.pairs[0]).toEqual(pair)
})

it('轮换队友未上场不算同场，也不能通过篡改直播存档新增第二次黄金连线', () => {
  const w = readyWorld()
  const lineup = partners(w)
  const bench = w.clubs[w.clubId].squadIds.map(id => w.players[id])
    .find(p => !p.isUser && p.position !== 'GK' && !lineup.includes(p))!
  choose(w, bench.id)
  w.office!.duo!.pairs[0].training = 9
  const report = game(w)
  expect(report.keyMoments!.flatMap(m => m.options).some(o => o.id.startsWith('duo:'))).toBe(false)
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  expect(w.office!.duo!.pairs[0].games).toBe(0)
  const other = readyWorld()
  choose(other, partners(other)[0].id)
  other.office!.duo!.pairs[0].training = 9
  const moments = game(other).keyMoments!
  const option = moments.flatMap(m => m.options).find(o => o.id.startsWith('duo:'))!
  moments.at(-1)!.options.push(option)
  expect(() => importWorld(exportWorld(other))).toThrow()
})

it('默契 60 可反向做球，玩家射门，合练搭档助攻', () => {
  const w = readyWorld()
  const player = partners(w)[0]
  choose(w, player.id)
  w.office!.duo!.pairs[0].training = 15
  const report = game(w)
  const id = 'relay:' + player.id
  const m = report.keyMoments!.find(item => item.options.some(o => o.id === id))
  expect(m).toBeDefined()
  const loaded = importWorld(exportWorld(w))
  const first = loaded.lastMatch!.keyMoments!.flatMap(k => k.options).find(o => o.id === id)!
  first.id = 'relay:' + loaded.playerId
  expect(() => importWorld(exportWorld(loaded))).toThrow()
  for (const item of report.keyMoments!) {
    if (item.id === m!.id) break
    resolveKeyMoment(w, item.id, item.defaultOptionId)
  }
  m!.roll = 0
  expect(resolveKeyMoment(w, m!.id, id, { advance: false })).toBe(report)
  expect(report.goals.at(-1)).toMatchObject({ scorerId: w.playerId, assistId: player.id })
  expect(m!.outcome?.textZh).toContain('回做')
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  expect(importWorld(exportWorld(w)).office!.duo!.pairs[0].links).toBe(1)
})
