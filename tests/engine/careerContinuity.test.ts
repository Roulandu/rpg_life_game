import { expect, it } from 'vitest'
import { generateDailyEvents, endSeason } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('回归: 往季同日已处理的消息不能吞掉本季伤病事件', () => {
  const world = readyWorld()
  world.players[world.playerId].injury = { kind: '拉伤', daysLeft: 15, severity: 2 }
  const first = generateDailyEvents(world, null)[0]!
  first.status = 'resolved'
  world.season++
  world.eventMemory = {}
  const next = generateDailyEvents(world, null)
  expect(next[0]?.templateId).toBe('injury_concern')
  expect(generateDailyEvents(world, null)).toHaveLength(0)
  expect(world.events[first.id].status).toBe('resolved')
})

it('回归: 同位置竞争对手确实与主角同位置', () => {
  const w = readyWorld(42)
  const rival = Object.values(w.relationships).find(r => r.summary.includes('竞争同一个位置'))!
  expect(w.players[rival.id.slice('rel:teammate:'.length)].position).toBe(w.players[w.playerId].position)
})

it('回归: 连续换季维持阵容、青训梯队和唯一球员身份', () => {
  const w = readyWorld(42)
  const initial = Object.keys(w.players).length
  for (let i = 0; i < 12; i++) {
    endSeason(w)
    const roster = Object.values(w.clubs).flatMap(c => c.squadIds)
    expect(new Set(roster).size).toBe(initial)
    const ai = roster.map(id => w.players[id]).filter(p => !p.isUser)
    expect(ai.some(p => p.age <= 21)).toBe(true)
    expect(Math.max(...ai.map(p => p.age))).toBeLessThan(40)
    for (const club of Object.values(w.clubs)) {
      expect(club.squadIds.every(id => w.players[id].clubId === club.id)).toBe(true)
    }
  }
})
