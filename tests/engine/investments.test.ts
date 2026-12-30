import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'
import { accrueDailyFinance, postWeeklyLedger } from '../../src/engine/financeDaily'
import * as engine from '../../src/engine'
import { eventTemplateById } from '../../src/domain'

function retiredApi(name: string) {
  expect(engine).not.toHaveProperty(name)
}

it('不再对外提供 openInvestment', () => retiredApi('openInvestment'))
it('不再对外提供 closeInvestment', () => retiredApi('closeInvestment'))
it('不再对外提供 settleInvestmentsWeekly', () => retiredApi('settleInvestmentsWeekly'))

function removedEvent(id: string) {
  expect(eventTemplateById(id)).toBeUndefined()
}

it('移除非足球待办 fn_first_statement', () => removedEvent('fn_first_statement'))
it('移除非足球待办 fn_family_request', () => removedEvent('fn_family_request'))
it('移除非足球待办 fn_sponsor_advance', () => removedEvent('fn_sponsor_advance'))
it('移除非足球待办 fn_rent_surprise', () => removedEvent('fn_rent_surprise'))
it('移除非足球待办 fn_car_accident', () => removedEvent('fn_car_accident'))
it('移除非足球待办 fn_agent_invest_pitch', () => removedEvent('fn_agent_invest_pitch'))
it('移除非足球待办 fn_charity_ask', () => removedEvent('fn_charity_ask'))
it('移除非足球待办 md_sponsor_shoot', () => removedEvent('md_sponsor_shoot'))
it('移除非足球待办 agent_sponsor', () => removedEvent('agent_sponsor'))
it('移除非足球待办 dl_neighbour_noise', () => removedEvent('dl_neighbour_noise'))
it('移除非足球待办 dl_pet_vet', () => removedEvent('dl_pet_vet'))
it('移除非足球待办 dl_laundry_lost', () => removedEvent('dl_laundry_lost'))
it('移除非足球待办 md_press_duty', () => removedEvent('md_press_duty'))
it('移除非足球待办 md_photo_leak', () => removedEvent('md_photo_leak'))

function verifyBalance(balance: number) {
  const w = readyWorld()
  w.finance.balance = balance
  for (let i = 0; i < 7; i++) accrueDailyFinance(w)
  const result = postWeeklyLedger(w)
  expect(result.expenses).toBe(0)
  expect(w.finance.balance).toBe(balance + w.players[w.playerId].contract.wageWeekly)
  expect(w.finance.ledger[0].amount).toBe(result.net)
}

it('余额 0 不产生利息和固定支出', () => verifyBalance(0))
it('余额 1 不产生利息和固定支出', () => verifyBalance(1))
it('余额 100000 不产生利息和固定支出', () => verifyBalance(100000))
it('余额 2000000 不产生利息和固定支出', () => verifyBalance(2000000))
