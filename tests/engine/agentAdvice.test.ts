import { expect, it } from 'vitest'
import { careerAction } from '../../src/engine/office'
import { careerOffers } from '../../src/engine/transfers'
import { foreignOffers } from '../../src/engine/abroad'
import { getRelationshipByRole } from '../../src/engine/relationships'
import { exportWorld, importWorld } from '../../src/db'
import { createRng } from '../../src/lib'
import { readyWorld } from '../fixtures/matchday'

it('经纪人能力在读档和国内外报价中一致，影响实际加薪', () => {
  const steps = new Set<number>()
  for (const seed of [1, 2, 3, 4, 5, 42]) {
    const w = readyWorld(seed)
    const offer = careerOffers(w)[0]
    const advice = offer.agent
    expect(advice.skill).toBeGreaterThan(0)
    expect(foreignOffers(w)[0].agent.skill).toBe(advice.skill)
    expect(careerOffers(importWorld(exportWorld(w)))[0].agent).toEqual(advice)
    expect(advice.risk).toBe(0)
    steps.add(advice.raisePercent)
    careerAction(w, { type: 'negotiate', id: offer.id })
    const wage = w.players[w.playerId].contract.wageWeekly
    expect(careerOffers(w)[0].wage).toBe(Math.round(wage * (1.08 + advice.raisePercent / 100)))
  }
  expect(steps.size).toBeGreaterThan(1)
}, 12000)

it('显示的第二轮撤回概率与结算一致，信任上升能降低风险', () => {
  const w = readyWorld(42)
  const agent = getRelationshipByRole(w, 'agent')!
  const first = careerOffers(w)[0]
  careerAction(w, { type: 'negotiate', id: first.id })
  agent.trust = 0
  const risky = careerOffers(w)[0].agent
  agent.trust = 100
  const safe = careerOffers(w)[0].agent
  expect(safe.risk).toBeLessThan(risky.risk)
  expect(safe.tip).not.toBe(risky.tip)
  const withdrawn = createRng(w.seed, 'counter', first.id).chance(safe.risk / 100)
  const result = careerAction(w, { type: 'negotiate', id: first.id })
  expect(result?.includes('破裂')).toBe(withdrawn)
})

it('签字费实收预览与唯一佣金一致，租借无佣金', () => {
  const w = readyWorld(42)
  const [offer, loan] = careerOffers(w)
  expect(loan.agent).toMatchObject({ commission: 0, net: 0 })
  const balance = w.finance.balance
  careerAction(w, { type: 'accept', id: offer.id })
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeNull()
  const ledger = w.finance.ledger.filter(e => e.label === '经纪人佣金')
  expect(ledger.map(e => e.amount)).toEqual([-offer.agent.commission])
  expect(offer.agent.commission).toBe(Math.round(offer.bonus * 0.05))
  expect(w.finance.balance - balance).toBe(offer.agent.net)
})