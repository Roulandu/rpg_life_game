import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { playDay } from '../../src/engine'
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

it('广告与见面会共享档期，体能和商业曝光独立结算', () => {
  const w = signed()
  const p = w.players[w.playerId]
  p.fitness = 12
  expect(careerAction(w, { type: 'shoot' })).toBeNull()
  expect(careerAction(w, { type: 'brandVisit' })).toBeTruthy()
  expect(p.fitness).toBe(7)
  expect(p.reputation).toMatchObject({ fanbase: 23, media: 11 })
  p.fitness = 100
  expect(careerAction(w, { type: 'shoot' })).toBeNull()
  w.week = 4
  officeSunday(w)
  expect(careerAction(w, { type: 'shoot' })).toBeTruthy()
  expect(p.fitness).toBe(92)
  expect(p.reputation).toMatchObject({ fanbase: 24, media: 14 })
})

it('续签后原价结清，跨季一次涨价并重置档期，只产生一份新季付款', () => {
  const w = signed(35)
  expect(careerAction(w, { type: 'renewSponsor' })).toBeNull()
  expect(careerAction(w, { type: 'shoot' })).toBeTruthy()
  const money = w.finance.balance
  expect(careerAction(w, { type: 'renewSponsor' })).toBeTruthy()
  expect(careerAction(w, { type: 'renewSponsor' })).toBeNull()
  expect(w.finance.balance).toBe(money)
  const loaded = importWorld(exportWorld(w))
  while (loaded.season === w.season) {
    expect(weeklySponsorshipIncome(loaded)).toBe(9000)
    playDay(loaded, { autoResolve: true })
  }
  expect(loaded.finance.sponsorships).toHaveLength(1)
  expect(weeklySponsorshipIncome(loaded)).toBe(9900)
  expect(loaded.office?.sponsor).toMatchObject({ weekly: 9900, due: 4, misses: 0, fulfilled: false })
  expect(careerAction(loaded, { type: 'renewSponsor' })).toBeNull()
  expect(importWorld(exportWorld(loaded)).office).toEqual(loaded.office)
})

it('缺席只罚一次并影响曝光，拒绝有违约记录的续签，第二次违约解约停付', () => {
  const w = signed(31)
  w.week = 34
  w.finance.balance = 0
  officeSunday(w)
  officeSunday(w)
  expect(w.finance.debt).toBe(9000)
  expect(w.players[w.playerId].reputation.media).toBeLessThan(10)
  const last = structuredClone(w)
  expect(careerAction(last, { type: 'shoot' })).toBeTruthy()
  expect(careerAction(last, { type: 'renewSponsor' })).toBeNull()
  w.week = 38
  officeSunday(w)
  officeSunday(w)
  expect(w.finance.debt).toBe(18000)
  expect(w.office?.sponsor).toBeUndefined()
  expect(weeklySponsorshipIncome(w)).toBe(0)
  expect(w.news.filter(n => n.title.includes('品牌解约'))).toHaveLength(1)
})
it('最后一期完成但未续签时如期停付，不影响其他有效赞助', () => {
  const w = signed(35)
  const other = { name: '青训伙伴', weekly: 3000, endSeason: w.season + 1 }
  w.finance.sponsorships.push(other)
  expect(careerAction(w, { type: 'shoot' })).toBeTruthy()
  w.week = 38
  officeSunday(w)
  expect(w.office?.sponsor).toBeUndefined()
  expect(w.finance.sponsorships).toEqual([other])
  expect(weeklySponsorshipIncome(w)).toBe(3000)
  expect(w.finance.ledger.some(e => e.label === '代言违约金')).toBe(false)
})
