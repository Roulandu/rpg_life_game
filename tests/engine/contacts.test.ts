import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, playDay, applyChatActionProposal } from '../../src/engine'
import { agentRates } from '../../src/engine/agentAdvice'
import { selectionAdvice } from '../../src/engine/matchUser'
import { changeContacts } from '../../src/engine/clubContacts'
import { adjustRelationship } from '../../src/engine/relationships'
import { reviewPromises } from '../../src/engine/socialStory'
import { resolveChatAction } from '../../src/llm'
import { readyWorld } from '../fixtures/matchday'

it('连续四周产生独立对话与重点摘要，信任实际影响选人和谈判', () => {
  const w = readyWorld(42)
  const people = Object.values(w.relationships)
  const coach = people.find(p => p.role === 'coach')!
  const agent = people.find(p => p.role === 'agent')!
  const before = selectionAdvice(w).score
  expect(careerAction(w, { type: 'visit', id: coach.id })).toContain('约定')
  expect(selectionAdvice(w).score).toBeGreaterThan(before)
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  expect(careerAction(w, { type: 'visit', id: coach.id })).toContain('兑现')
  for (let i = 0; i < 7; i++) playDay(w, { autoResolve: true })
  const risk = agentRates(w).withdrawal
  expect(careerAction(w, { type: 'listen', id: agent.id })).toContain('合同')
  expect(agentRates(w).withdrawal).toBeLessThan(risk)
  const bond = w.office!.connections![agent.id]
  expect(bond.facts![0]).toMatchObject({ week: 3, day: 1, kind: '对话', weight: 2 })
  expect(bond.facts![0].reply).toContain('合同')
  expect(careerAction(w, { type: 'visit', id: agent.id })).toBeNull()
  for (let i = 0; i < 14; i++) playDay(w, { autoResolve: true })
  const saved = importWorld(exportWorld(w))
  const records = Object.values(saved.office!.connections!)
  expect(records.find(v => v.name === coach.nameZh)?.digests?.[0]).toContain('兑现')
  expect(records.find(v => v.name === agent.nameZh)?.digests?.[0]).not.toContain('兑现')
})

it('每四周按本队关系处理更衣室反馈，重复结算、离队球员不能叠加', () => {
  const w = readyWorld(42)
  const mates = Object.values(w.relationships).filter(r => r.role === 'teammate')
  for (const mate of mates) mate.trust = 75
  const p = w.players[w.playerId]
  p.morale = 50
  w.day = 7
  for (let week = 1; week <= 4; week++) {
    w.week = week
    reviewPromises(w)
    reviewPromises(w)
  }
  expect(p.morale).toBe(52)
  expect(w.news.filter(n => n.id.startsWith('room:'))).toHaveLength(1)
  for (const mate of mates) w.players[mate.id.slice('rel:teammate:'.length)].clubId = 'other'
  for (let week = 5; week <= 8; week++) {
    w.week = week
    reviewPromises(w)
  }
  expect(p.morale).toBe(52)
})

it('转会后同名教练不串记忆，旧约取消，回到原队保留原文', () => {
  const w = readyWorld(42)
  const old = w.clubs[w.clubId]
  const other = Object.values(w.clubs).find(c => c.id !== old.id)!
  other.coach = { ...old.coach }
  const coach = Object.values(w.relationships).find(r => r.role === 'coach')!
  careerAction(w, { type: 'visit', id: coach.id })
  w.clubId = other.id
  changeContacts(w, old, other)
  w.week++
  expect(careerAction(w, { type: 'visit', id: coach.id })).not.toContain('兑现')
  w.clubId = old.id
  changeContacts(w, other, old)
  const sameName = Object.values(w.office!.connections!).filter(c => c.name === coach.nameZh)
  expect(sameName).toHaveLength(2)
  expect(sameName.every(c => !c.due && c.entries.length)).toBe(true)
})

it('越界、非有限数、伪造人物与提案重放不会产生额外效果', () => {
  const w = readyWorld(42)
  const coach = Object.values(w.relationships).find(r => r.role === 'coach')!
  const original = structuredClone(coach)
  adjustRelationship(coach, NaN, 1)
  adjustRelationship(coach, 1, Infinity)
  expect(coach).toEqual(original)
  expect(careerAction(w, { type: 'listen', id: '__proto__' })).toBeNull()
  const proposal = resolveChatAction(w, 'talk_coach')!
  const before = JSON.stringify(w)
  for (const delta of [NaN, 15, 2.2, Infinity]) {
    const fake = structuredClone(proposal)
    fake.effects[0].delta = delta
    expect(applyChatActionProposal(w, fake)).toBeUndefined()
  }
  expect(applyChatActionProposal(w, { ...proposal, targetId: 'absent' })).toBeUndefined()
  expect(JSON.stringify(w)).toBe(before)
  coach.trust = 99
  expect(applyChatActionProposal(w, proposal)).toBe('与教练谈话')
  expect(coach.trust).toBe(100)
  expect(applyChatActionProposal(w, proposal)).toBeUndefined()
  expect(Object.values(w.office!.connections!)[0].facts![0].text).toContain('+1')
})
it('接近上限只记录实际获得的信任与士气，失约时同样按边界报告', () => {
  const w = readyWorld(42)
  const agentContact = Object.values(w.relationships).find(r => r.role === 'agent')!
  const visit = { type: 'visit', id: agentContact.id } as const
  agentContact.trust = 99
  expect(careerAction(w, visit)).toContain('信任 +1')
  w.week++
  w.players[w.playerId].morale = 99
  expect(careerAction(w, visit)).toContain('信任 +0、士气 +1')
  expect(w.office!.connections![agentContact.id].facts![0].text).toContain('信任 +0')
  w.week++
  careerAction(w, visit)
  w.week++
  agentContact.trust = 1
  agentContact.tension = 99
  reviewPromises(w)
  expect(w.office!.connections![agentContact.id].facts![0].text).toContain('信任 −1、紧张 +1')
})

it('摘要跨季按实际四周滚动，七次回顾后只保留最近六期', () => {
  const w = readyWorld(42)
  const person = Object.values(w.relationships).find(r => r.role === 'family')!
  w.week = 37
  w.day = 7
  for (let n = 0; n < 28; n++) {
    w.players[w.playerId].fitness = 100
    careerAction(w, { type: 'listen', id: person.id })
    reviewPromises(w)
    if (w.week++ === 38) {
      w.season++
      w.week = 1
    }
  }
  const bond = w.office!.connections![person.id]
  expect(bond.digests).toHaveLength(6)
  expect(bond.digests![0]).toContain('第26周')
  expect(bond.entries).toHaveLength(6)
})
