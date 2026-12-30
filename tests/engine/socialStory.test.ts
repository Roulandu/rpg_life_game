import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, careerOffers, playDay } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('经纪人能记住单独的约定，跨周兑现后反馈不被其他人的记录覆盖', () => {
  const w = readyWorld(42)
  const agentContact = Object.values(w.relationships).find(r => r.role === 'agent')!
  const visit = { type: 'visit', id: agentContact.id } as const
  expect(careerAction(w, visit)).toContain('约定')
  const loaded = importWorld(exportWorld(w))
  loaded.week++
  expect(careerAction(loaded, visit)).toContain('兑现')
  const bond = Object.values(loaded.office!.connections!).find(c => c.name === agentContact.nameZh)!
  expect(bond.entries).toHaveLength(2)
  expect(bond.due).toBeUndefined()
  expect(careerAction(loaded, visit)).toBeNull()
  expect(loaded.relationships[agentContact.id].trust).toBeGreaterThan(agentContact.trust)
})

it('公开表态留给下一场俱乐部比赛核验，赛后只能回应一次且读档保留', () => {
  const w = readyWorld(42)
  careerAction(w, { type: 'interview', id: 'bold' })
  expect(w.office?.statement?.bold).toBe(true)
  const loaded = importWorld(exportWorld(w))
  for (let i = 0; i < 7; i++) playDay(loaded, { autoResolve: true })
  expect(loaded.office?.statement).toBeUndefined()
  expect(loaded.office?.press?.fixture).toBe(loaded.lastMatch?.fixtureId)
  expect(loaded.office?.press?.text).toContain('首发')
  const answer = { type: 'debrief', id: 'credit' } as const
  expect(careerAction(loaded, answer)).toContain('队友')
  expect(careerAction(importWorld(exportWorld(loaded)), answer)).toBeNull()
})

it('失约只处理一次，转会后不向新球队兑现旧队表态', () => {
  const w = readyWorld(42)
  const agent = Object.values(w.relationships).find(r => r.role === 'agent')!
  careerAction(w, { type: 'visit', id: agent.id })
  for (let d = 0; d < 21; d++) playDay(w, { autoResolve: true })
  expect(w.news.filter(n => n.title.includes('错过约定'))).toHaveLength(1)
  careerAction(w, { type: 'interview', id: 'bold' })
  careerAction(w, { type: 'accept', id: careerOffers(w)[0].id })
  expect(w.office?.statement).toBeUndefined()
  expect(w.office?.press).toBeUndefined()
})
