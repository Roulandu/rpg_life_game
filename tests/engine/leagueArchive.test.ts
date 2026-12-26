import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { endSeason, foreignOffers, foreignStandings, playDay } from '../../src/engine'
import { signAbroad } from '../../src/engine/abroad'
import { createLeaguesAndClubs, generateWorld } from '../../src/world'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { readyWorld } from '../fixtures/matchday'

function start() {
  const w = generateWorld(testOptions({ seed: 1, clubId: 'club:ENG:1:19' }), TEST_NOW)
  Object.assign(w.players[w.playerId].attributes, readyWorld(1).players[w.playerId].attributes)
  return w
}

function leave(w: ReturnType<typeof start>) {
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  w.week = 19
  return o
}

it('夏窗离队后冬窗回归，预算、人物、积分和已完成交易均接续', () => {
  const origin = start()
  const old = structuredClone(origin.clubs[origin.clubId])
  const mate = Object.values(origin.relationships).find(r => r.role === 'teammate')!
  mate.trust = 93
  const player = origin.players[mate.id.slice('rel:teammate:'.length)]
  player.morale = 88
  const out = leave(origin)
  const w = importWorld(exportWorld(origin))
  const back = foreignOffers(w).find(o => o.clubId === old.id)!
  const before = foreignStandings(w, 'ENG', 1)
  const balance = w.finance.balance
  const contract = w.finance.ledger.length
  expect(signAbroad(w, back.id, createLeaguesAndClubs(720, back.clubId))).toBeTruthy()
  expect(w.clubs[old.id].budget).toBe(old.budget + out.fee - back.fee)
  expect(w.clubs[old.id].coach).toEqual(old.coach)
  expect(w.relationships[mate.id]).toEqual(mate)
  expect(w.players[player.id]).toMatchObject({ name: player.name, morale: 88, contract: player.contract })
  expect(foreignStandings(w, 'ENG', 1)).toEqual(before)
  expect(w.finance.balance).toBe(balance + back.agent.net)
  expect(w.finance.ledger.length).toBe(contract + 2)
  expect(w.departed?.ENG).toBeUndefined()
  expect(w.departed?.KOR).toBeDefined()
  expect(importWorld(exportWorld(w))).toEqual(w)
})

it('已离开的联赛预算不足时拒绝成交，不能借重建刷新经费', () => {
  const w = start()
  const old = w.clubId
  const sale = leave(w)
  const back = foreignOffers(w).find(o => o.clubId === old)!
  expect(sale.fee).toBeGreaterThan(0)
  w.departed!['ENG'].clubs[old].budget = 0
  const before = structuredClone(w)
  expect(foreignOffers(w).some(o => o.id === back.id)).toBe(false)
  expect(signAbroad(w, back.id, createLeaguesAndClubs(w.seed, old))).toBeNull()
  expect(w).toEqual(before)
})

it('离境后只保留当季统计，换季清除统计但保留名单和原俱乐部预算', () => {
  const w = start()
  const old = w.clubId
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  leave(w)
  const saved = w.departed?.ENG
  expect(saved?.clubs[old].squadIds).not.toContain(w.playerId)
  expect(Object.keys(saved!.stats).length).toBeGreaterThan(0)
  const budget = saved!.clubs[old].budget
  endSeason(w)
  expect(w.departed?.ENG.stats).toEqual({})
  expect(w.departed?.ENG.clubs[old].budget).toBe(budget)
  expect(importWorld(exportWorld(w))).toEqual(w)
})
it('回到同一赛季不重算离境前的出场，仅追加离队后的十七轮', () => {
  const w = start()
  const old = w.clubId
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  const before = w.clubs[old].squadIds.filter(id => id !== w.playerId).map(id => ({ ...w.players[id].seasonStats }))
  leave(w)
  const back = foreignOffers(w).find(o => o.clubId === old)!
  expect(signAbroad(w, back.id, createLeaguesAndClubs(w.seed, old))).toBeTruthy()
  const after = w.clubs[old].squadIds.filter(id => id !== w.playerId).map(id => w.players[id].seasonStats)
  expect(before.some(line => line.appearances === 1)).toBe(true)
  expect(after.every(line => line.appearances <= 18)).toBe(true)
  expect(after.reduce((n, line) => n + line.starts, 0)).toBe(
    before.reduce((n, line) => n + line.starts, 0) + 17 * 11,
  )
})
