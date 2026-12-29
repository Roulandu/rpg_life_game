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

function borrow(choice: string) {
  const w = readyWorld()
  const template = eventTemplateById(loan)!
  const id = 'event:2026:1:1:' + loan
  w.events[id] = {
    id, templateId: loan, title: template.title, body: template.body,
    season: w.season, week: w.week, day: w.day, createdAtWeek: w.week,
    expiresWeek: w.week, status: 'open', source: 'template', choices: template.choices,
  }
  const receipt = resolveEvent(w, id, choice)!
  expect(receipt.resultText).not.toMatch(/没在下周还|赛季最后|后来|第二天/)
  return importWorld(exportWorld(w))
}

it('回归: 借款只能触发一次，下周发薪时还款且重载不重复入账', () => {
  const w = borrow('lend')
  expect(eventTemplateById(loan)?.once).toBe(true)
  const paid = () => w.finance.ledger.filter(r => r.label === '队友还款')
  w.day = 7
  officeSunday(w)
  expect(paid()).toHaveLength(0)
  w.week++
  officeSunday(w)
  expect(paid().map(e => e.amount)).toEqual([60000])
  expect(w.news.some(n => n.title === '队友还款')).toBe(true)
  const again = importWorld(exportWorld(w))
  officeSunday(again)
  expect(again.finance.ledger.filter(r => r.label === '队友还款')).toHaveLength(1)
})

it.each(['half_gift', 'refuse'])('回归: %s 当天不预支未来，赠款和拒绝不产生借款收益', choice => {
  const w = borrow(choice)
  w.week++
  w.day = 7
  officeSunday(w)
  expect(w.finance.ledger.some(e => e.label === '队友还款')).toBe(false)
})

it('回归: 旧档完整选项只记得曾收到借款请求，不追认贷款或重复派发', () => {
  const w = borrow('refuse')
  const old = Object.values(w.events).find(e => e.templateId === loan)!
  old.choices = eventTemplateById(loan)!.choices
  w.eventOnceUsed = []
  w.week++
  generateDailyEvents(w, null)
  expect(w.eventOnceUsed).toContain(loan)
  w.day = 7
  officeSunday(w)
  expect(w.finance.ledger.some(r => r.label === '队友还款')).toBe(false)
})

it('回归: 赛季最后一周的借款在下赛季首个发薪日照常归还', () => {
  const w = borrow('lend')
  const receipt = Object.values(w.events).find(e => e.templateId === loan)!
  receipt.week = w.totalWeeks
  w.season++
  w.week = 1
  w.day = 7
  officeSunday(w)
  expect(w.finance.ledger.filter(r => r.label === '队友还款')).toHaveLength(1)
})

it('回归: 快进不能跳过到期的约定，按天可以主动放弃', () => {
  const w = readyWorld()
  const person = Object.values(w.relationships).find(r => r.role === 'family')!
  careerAction(w, { type: 'visit', id: person.id })
  w.week = 2
  w.day = 7
  const fast = advanceUntilDecision(w, 7)
  expect(fast.days).toHaveLength(0)
  expect(fast.stopReason).toBe('milestone')
  const next = startDay(w).world
  expect(next.news.filter(n => n.title.includes('错过约定'))).toHaveLength(1)
})
