import { expect, it } from 'vitest'
import { sponsorRenewal } from '../../src/domain/office'
import { careerAction } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('只在末期履约后开放续约，连续加价有上限，付款记录不符时拒绝', () => {
  const w = readyWorld(42)
  careerAction(w, { type: 'sponsor' })
  careerAction(w, { type: 'shoot' })
  expect(sponsorRenewal(w)?.available).toBe(false)
  const deal = w.office!.sponsor!
  const pay = w.finance.sponsorships[0]
  deal.due = 38
  deal.weekly = pay.weekly = Math.round(deal.weekly * 1.5)
  expect(sponsorRenewal(w)).toMatchObject({ available: true, nextWeekly: pay.weekly })
  pay.weekly++
  expect(sponsorRenewal(w)).toBeNull()
})