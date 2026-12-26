import { expect, it } from 'vitest'
import { careerAction } from '../../src/engine/office'
import { careerOffers } from '../../src/engine/transfers'
import { foreignOffers, signAbroad } from '../../src/engine/abroad'
import { finalizeLiveMatch } from '../../src/engine/matchFinalize'
import { simulateUserFixture } from '../../src/engine/match'
import { createLeaguesAndClubs } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('触发旧解约金时新东家只付约定金额，签字费和佣金只结算一次', () => {
  const w = readyWorld(42)
  const old = w.clubs[w.clubId]
  const p = w.players[w.playerId]
  p.contract.releaseClause = 500000
  const offer = careerOffers(w)[0]
  const buyer = w.clubs[offer.clubId]
  const before = [old.budget, buyer.budget, w.finance.balance]
  expect(offer.fee).toBe(500000)
  expect(foreignOffers(w)[0].fee).toBe(500000)
  expect(offer.buyout).toBe(true)
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeTruthy()
  expect(careerAction(w, { type: 'accept', id: offer.id })).toBeNull()
  expect(old.budget).toBe(before[0] + offer.fee)
  expect(buyer.budget).toBe(before[1] - offer.fee)
  expect(w.finance.balance).toBe(before[2] + offer.bonus - Math.round(offer.bonus * 0.05))
  expect(p.contract.releaseClause).toBe(offer.releaseClause)
  expect(p.contract.appearanceBonus).toBeGreaterThan(0)
})

it('海外还价可落盘，第二轮破裂或加薪的结果可重放且不能第三轮', () => {
  const results = new Set<string>()
  for (const seed of [1, 2, 3, 4, 5, 42, 68, 2026]) {
    const w = readyWorld(seed)
    const first = foreignOffers(w)[0]
    const action = { type: 'negotiateAbroad', id: first.id } as const
    expect(careerAction(w, action)).toBeTruthy()
    const next = foreignOffers(w)[0]
    expect(next.wage).toBeGreaterThan(first.wage)
    expect(next.appearanceBonus).toBeGreaterThan(first.appearanceBonus)
    const loaded = importWorld(exportWorld(w))
    const title = careerAction(w, action)!
    expect(careerAction(loaded, action)).toBe(title)
    results.add(title)
    expect(careerAction(w, action)).toBeNull()
    const final = foreignOffers(w).find(o => o.id === first.id)
    if (!final) {
      expect(title).toContain('破裂')
      continue
    }
    expect(final.rounds).toBe(2)
    const dest = createLeaguesAndClubs(w.seed + w.season, final.clubId)
    expect(signAbroad(w, final.id, dest)).toBeTruthy()
    expect(w.players[w.playerId].contract).toMatchObject({
      wageWeekly: final.wage, signingBonus: final.bonus,
      appearanceBonus: final.appearanceBonus, releaseClause: final.releaseClause,
    })
  }
  expect(results.size).toBe(2)
}, 15000)

it('实际联赛出场仅在终场兑现一次，读档重复终场不补发', () => {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  p.contract.appearanceBonus = 7000
  const fixture = Object.values(w.fixtures).find(f => f.week === 1 && [f.homeId, f.awayId].includes(w.clubId))!
  const balance = w.finance.balance
  expect(simulateUserFixture(w, fixture).userPlayed).toBe(true)
  const loaded = importWorld(exportWorld(w))
  finalizeLiveMatch(loaded)
  expect(loaded.finance.balance).toBe(balance + 7000)
  expect(loaded.finance.ledger.filter(e => e.label === '合同联赛出场奖')).toHaveLength(1)
  expect(loaded.finance.statements?.[0].income).toBe(7000)
})

it('非法出场奖金和负解约金拒绝导入', () => {
  const w = readyWorld()
  const contract = w.players[w.playerId].contract
  contract.appearanceBonus = -1
  expect(() => importWorld(exportWorld(w))).toThrow()
  contract.appearanceBonus = 0
  contract.releaseClause = -1
  expect(() => importWorld(exportWorld(w))).toThrow()
})