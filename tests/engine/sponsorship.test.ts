import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, officeSunday, sponsorOffer } from '../../src/engine/office'
import { weeklySponsorshipIncome } from '../../src/engine/financeDaily'
import { readyWorld } from '../fixtures/matchday'

function signed(week = 1) {
  const w = readyWorld(42)
  w.week = week
  Object.assign(w.players[w.playerId].reputation, { national: 20, media: 10, fanbase: 20 })
  expect(careerAction(w, { type: 'sponsor' })).toBeTruthy()
  return w
}

it('全国和国际品牌在 35、65 分处开放', () => {
  const w = readyWorld()
  const rep = w.players[w.playerId].reputation
  for (const [score, expected] of [[34, 9000], [35, 35000], [64, 35000], [65, 80000]]) {
    rep.fanbase = rep.national = score
    expect(sponsorOffer(w).weekly).toBe(expected)
  }
})

function verifySigning(week: number) {
  const w = signed(week)
  const before = w.players[w.playerId].fitness
  officeSunday(w)
  const loaded = importWorld(exportWorld(w))
  expect(weeklySponsorshipIncome(loaded)).toBe(9000)
  expect(loaded.players[w.playerId].fitness).toBe(before)
  expect(loaded.finance.ledger.some(e => e.label.includes('违约'))).toBe(false)
  expect(careerAction(loaded, { type: 'sponsor' })).toBeNull()
}

it('第 1 周签约无需额外动作，存读后金额不变', () => verifySigning(1))
it('第 4 周签约无需额外动作，存读后金额不变', () => verifySigning(4))
it('第 15 周签约无需额外动作，存读后金额不变', () => verifySigning(15))
it('第 38 周签约无需额外动作，存读后金额不变', () => verifySigning(38))

it('赛季到期后允许新签，旧代言不重复支付', () => {
  const w = signed()
  w.season++
  expect(weeklySponsorshipIncome(w)).toBe(0)
  expect(careerAction(w, { type: 'sponsor' })).toBeTruthy()
  officeSunday(w)
  expect(w.finance.sponsorships).toHaveLength(1)
  expect(weeklySponsorshipIncome(w)).toBe(9000)
})
