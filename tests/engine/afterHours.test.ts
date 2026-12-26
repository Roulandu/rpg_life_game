import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, generateDailyEvents, playDay, resolveEvent } from '../../src/engine'
import { applyDailyAction } from '../../src/engine/training'
import { readyWorld } from '../fixtures/matchday'

it.each(['charity', 'camp'] as const)('周计划 %s 与即时活动共用一次额度，不重复扣费', extra => {
  const w = readyWorld(42)
  w.weekPlan.extra = extra
  w.finance.balance = 100000
  for (let n = 0; n < 5; n++) playDay(w, { autoResolve: true })
  const cost = extra === 'charity' ? 15000 : 30000
  expect(w.finance.balance).toBe(100000 - cost)
  expect(w.finance.statements![0].details!.activity).toBe(cost)
  expect(careerAction(w, { type: extra })).toBeNull()
  expect(importWorld(exportWorld(w)).weekPlan.extra).toBe(extra)
})

it('伤停、资金不足或已用额度时不扣费，不阻塞之后的推进', () => {
  const w = readyWorld(42)
  w.players[w.playerId].injury = { kind: '拉伤', severity: 2, daysLeft: 10 }
  w.finance.balance = 40000
  applyDailyAction(w, 'camp')
  expect(w.finance.balance).toBe(40000)
  expect(w.news[0].title).toContain('未参加')
  expect(w.news[0].body).toContain('伤停期间无法参加')
  w.finance.balance = 100
  applyDailyAction(w, 'charity')
  expect(w.finance.balance).toBe(100)
  expect(w.news[0].body).toContain('可用现金不足')
  expect(w.office!.socialWeek).toBeUndefined()
  playDay(w, { autoResolve: true })
  expect(w.day).toBe(2)
})

it.each(['family', 'work', 'press', 'recovery'] as const)('离线 %s 触发、读档、两周后续与去重', line => {
  let w = readyWorld(42)
  w.settings.aiMode = 'template'
  if (line === 'press') careerAction(w, { type: 'interview', id: 'provocative' })
  else if (line === 'recovery') {
    w.players[w.playerId].injury = { kind: '拉伤', severity: 2, daysLeft: 5 }
    const e = generateDailyEvents(w, null)[0]
    expect(e.templateId).toBe('injury_concern')
    resolveEvent(w, e.id, 'listen')
  } else applyDailyAction(w, line === 'family' ? 'family' : 'agent')
  expect(w.office!.stories!.queue).toHaveLength(1)
  w = importWorld(exportWorld(w))
  const start = 'off_' + line
  const get = (id: string) => Object.values(w.events).find(e => e.templateId === id)
  for (let i = 0; i < 6 && !get(start); i++) playDay(w, { autoResolve: true })
  const event = get(start)!
  expect(event.source).toBe('template')
  expect(resolveEvent(w, event.id, 'accept')?.status).toBe('resolved')
  expect(resolveEvent(w, event.id, 'accept')).toBeNull()
  w = importWorld(exportWorld(w))
  for (let n = 0; n < 14; n++) playDay(w, { autoResolve: true })
  expect(get(start + '_return')).toBeUndefined()
  for (let n = 0; n < 7 && !get(start + '_return'); n++) playDay(w, { autoResolve: true })
  const finale = get(start + '_return')!
  expect(resolveEvent(w, finale.id, 'finish')?.status).toBe('resolved')
  expect(resolveEvent(w, finale.id, 'finish')).toBeNull()
  expect(w.office!.stories!.queue).toEqual([])
  expect(new Set(Object.values(w.events).map(e => e.createdAtDay)).size).toBe(Object.keys(w.events).length)
})

it('最后一周的后续跨季保留，伤病必发优先，退出后不再回访', () => {
  const w = readyWorld(42)
  w.week = w.totalWeeks
  w.day = 6
  applyDailyAction(w, 'family')
  w.day = 7
  w.players[w.playerId].injury = { kind: '拉伤', severity: 2, daysLeft: 9 }
  expect(generateDailyEvents(w, null)[0].templateId).toBe('injury_concern')
  expect(w.office!.stories!.queue).toHaveLength(1)
  w.season++
  w.week = w.day = 1
  w.players[w.playerId].injury = null
  w.eventMemory = {}
  const event = generateDailyEvents(w, null)[0]
  expect(event.templateId).toBe('off_family')
  expect(resolveEvent(w, event.id, 'decline')?.status).toBe('resolved')
  applyDailyAction(w, 'family')
  expect(w.office!.stories!.queue).toHaveLength(0)
})
it('商业酬劳由原模板决定，伪造存档选项不能提高收入', () => {
  const w = readyWorld(42)
  applyDailyAction(w, 'agent')
  w.day = 2
  const event = generateDailyEvents(w, null)[0]
  resolveEvent(w, event.id, 'accept')
  w.week += 2
  const final = generateDailyEvents(w, null)[0]
  expect(final.templateId).toBe('off_work_return')
  const loaded = importWorld(exportWorld(w))
  const fee = loaded.events[final.id].choices[0].effects.find(e => e.op === 'money')!
  fee.delta = 1000000
  const before = loaded.finance.balance
  resolveEvent(loaded, final.id, 'finish')
  expect(loaded.finance.balance - before).toBe(60000)
})

it('商业与争议并行时按天依次送达，两个后续分别结算一次', () => {
  const w = readyWorld(42)
  applyDailyAction(w, 'agent')
  careerAction(w, { type: 'interview', id: 'provocative' })
  expect(w.office!.stories!.queue.map(q => q.line)).toEqual(['work', 'press'])
  const delivered: string[] = []
  for (let i = 0; i < 26; i++) {
    const event = playDay(w, { autoResolve: true }).event
    if (!event?.templateId.startsWith('off_')) continue
    delivered.push(event.templateId)
    const choice = event.templateId.endsWith('_return') ? 'finish' : 'accept'
    expect(resolveEvent(w, event.id, choice)?.status).toBe('resolved')
    expect(resolveEvent(w, event.id, choice)).toBeNull()
  }
  expect(delivered).toEqual(['off_work', 'off_press', 'off_work_return', 'off_press_return'])
  expect(w.office!.stories!.queue).toHaveLength(0)
})
