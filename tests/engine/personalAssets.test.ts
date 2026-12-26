import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { eventTemplateById, type GameEvent } from '../../src/domain'
import { playDay, resolveEvent } from '../../src/engine'
import { careerAction } from '../../src/engine/office'
import { readyWorld } from '../fixtures/matchday'

function setup() {
  const w = readyWorld(42)
  const event: GameEvent = {
    id: 'purchase', title: '第一笔像样的积蓄', body: '试购', templateId: 'lifestyle_purchase',
    season: w.season, week: 1, day: 1, createdAtWeek: 1, expiresWeek: 2, source: 'template',
    choices: structuredClone(eventTemplateById('lifestyle_purchase')!.choices), status: 'open',
  }
  w.events[event.id] = event
  return w
}

it('事件购房需要真金白银，拒绝不改变事件，成功只扣一笔', () => {
  const w = setup()
  w.finance.balance = 299999
  const before = structuredClone(w)
  expect(resolveEvent(w, 'purchase', 'apartment')).toBeNull()
  expect(w).toEqual(before)
  w.finance.balance++
  expect(resolveEvent(w, 'purchase', 'apartment')).toBeTruthy()
  expect(resolveEvent(w, 'purchase', 'apartment')).toBeNull()
  expect(w.finance.personalAssets).toMatchObject([{ kind: 'apartment', value: 300000 }])
  expect(w.finance.balance).toBe(0)
  expect(w.finance.ledger.filter(e => e.amount === -300000)).toHaveLength(1)
})

it('周日维护自有住房和跑车，旧代步车单独折旧，周一读档不再扣费', () => {
  const w = setup()
  w.finance.balance = 2000000
  expect(resolveEvent(w, 'purchase', 'car')).toBeTruthy()
  expect(careerAction(w, { type: 'buyAsset', id: 'apartment' })).toBeTruthy()
  expect(careerAction(w, { type: 'buyCar' })).toBeTruthy()
  for (let day = 0; day < 7; day++) playDay(w, { autoResolve: true })
  const loaded = importWorld(exportWorld(w))
  playDay(loaded, { autoResolve: true })
  expect(loaded.finance.personalAssets?.map(a => a.value).sort()).toEqual([300300, 497000])
  expect(loaded.office!.carValue).toBe(1192800)
  expect(loaded.finance.ledger.filter(e => e.label.includes('养护')).map(e => e.amount).sort())
    .toEqual([-1000, -2500, -3500])
})

it('必要维护计入欠款，出售抵债有余才入现金，重复出售无效', () => {
  const w = readyWorld()
  w.finance.balance = 300000
  expect(careerAction(w, { type: 'buyAsset', id: 'car' })).toBeNull()
  expect(careerAction(w, { type: 'buyAsset', id: 'apartment' })).toBeTruthy()
  const id = w.finance.personalAssets![0].id
  w.finance.debt = 200000
  w.players[w.playerId].contract.wageWeekly = 0
  w.day = 7
  playDay(w, { autoResolve: true })
  expect(w.finance.balance).toBe(0)
  const debt = w.finance.debt
  expect(debt).toBeGreaterThanOrEqual(201000)
  expect(careerAction(w, { type: 'sellAsset', id })).toBeTruthy()
  expect(w.finance.debt).toBe(0)
  expect(w.finance.balance).toBe(300300 - debt)
  expect(careerAction(w, { type: 'sellAsset', id })).toBeNull()
  expect(w.finance.personalAssets).toEqual([])
})