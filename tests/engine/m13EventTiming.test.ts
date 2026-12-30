import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { eventTemplateById } from '../../src/domain'
import { advanceUntilDecision, careerAction, generateDailyEvents, playDay, resolveEvent, startDay } from '../../src/engine'
import { officeSunday } from '../../src/engine/office'
import { readyWorld } from '../fixtures/matchday'

const talk = 'mw_coach_role_call'
const loan = 'fn_teammate_loan'

it('回归: 赛前讲话停在真实开球前，开球即失效且同季只发一次', () => {
  const w = readyWorld(462852)
  w.day = 6
  const result = startDay(w)
  expect(result.event?.templateId).toBe(talk)
  expect(result.stopReason).toBe('event')
  expect(result.world.day).toBe(7)
  const id = result.event!.id
  const acted = importWorld(exportWorld(result.world))
  expect(resolveEvent(acted, id, 'discipline')?.status).toBe('resolved')
  const live = startDay(result.world)
  expect(live.live).toBe(true)
  expect(live.world.events[id].status).toBe('expired')
  expect(resolveEvent(live.world, id, 'freedom')).toBeNull()
  for (let i = 0; i < 27; i++) playDay(live.world, { autoResolve: true })
  expect(Object.values(live.world.events).filter(e => e.templateId === talk)).toHaveLength(1)
})

it('回归: 伤停、无法出场、无比赛和赛后均不派发赛前讲话', () => {
  const w = readyWorld()
  w.day = 6
  w.players[w.playerId].injury = { kind: '拉伤', daysLeft: 10, severity: 1 }
  expect(startDay(w).event?.templateId).not.toBe(talk)
  w.players[w.playerId].injury = null
  w.players[w.playerId].fitness = 10
  expect(startDay(w).event?.templateId).not.toBe(talk)
  w.players[w.playerId].fitness = 100
  w.day = 1
  expect(generateDailyEvents(w, null)[0]?.templateId).not.toBe(talk)
  w.day = 7
  const post = playDay(w, { autoResolve: true })
  expect(post.event?.templateId).not.toBe(talk)
})

it('旧借款模板永久退出，新队友事件不占用现金', () => {
  expect(eventTemplateById(loan)).toBeUndefined()
  const rehearsal = eventTemplateById('fn_pair_practice')!
  expect(rehearsal.blocking).toBe(false)
  expect(rehearsal.choices.flatMap(c => c.effects).some(e => e.op === 'money')).toBe(false)
})

it.each(['half_gift', 'refuse', 'lend'])('旧借款选项 %s 不可触发或生成收益', choice => {
  const w = readyWorld()
  const balance = w.finance.balance
  w.events.loan = {
    id: 'loan', templateId: loan, title: '历史记录', body: '旧事件', season: w.season, week: 1, day: 1,
    createdAtWeek: 1, expiresWeek: 2, status: 'open', source: 'template',
    choices: [{ id: choice, label: '历史选项', description: '旧记录', effects: [{ op: 'money', delta: -600 }] }],
  }
  expect(resolveEvent(w, 'loan', choice)).toBeNull()
  expect(w.finance.balance).toBe(balance)
  w.week++
  w.day = 7
  officeSunday(w)
  expect(w.finance.ledger.some(e => e.label === '队友还款')).toBe(false)
})

it('跨季发薪不产生借款收益或补偿', () => {
  const w = readyWorld()
  w.eventOnceUsed.push(loan)
  w.week = w.totalWeeks
  w.day = 7
  playDay(w, { autoResolve: true })
  expect(w.week).toBe(1)
  expect(w.finance.ledger.some(r => r.label === '队友还款')).toBe(false)
})

it('家人支持没有到期打卡、失约处罚或快进中断', () => {
  const w = readyWorld()
  const family = Object.values(w.relationships).find(r => r.role === 'family')!
  const p = w.players[w.playerId]
  const fitness = p.fitness
  expect(careerAction(w, { type: 'visit', id: family.id })).toContain('家人')
  expect(p.fitness).toBe(fitness)
  expect(w.office!.connections![family.id].due).toBeUndefined()
  w.week++
  w.day = 7
  expect(advanceUntilDecision(w, 1).days).toHaveLength(1)
  officeSunday(w)
  expect(w.news.some(n => n.title.includes('错过约定'))).toBe(false)
})

it('回归: 快进不能跳过到期的约定，按天可以主动放弃', () => {
  const w = readyWorld()
  const person = Object.values(w.relationships).find(r => r.role === 'coach')!
  careerAction(w, { type: 'visit', id: person.id })
  w.week = 2
  w.day = 7
  const fast = advanceUntilDecision(w, 7)
  expect(fast.days).toHaveLength(0)
  expect(fast.stopReason).toBe('milestone')
  const next = startDay(w).world
  expect(next.news.filter(n => n.title.includes('错过约定'))).toHaveLength(1)
})
