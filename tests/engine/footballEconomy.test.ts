import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'
import { careerAction } from '../../src/engine'
import { accrueDailyFinance } from '../../src/engine/financeDaily'

it('无员工时不产生固定生活开销，注销购车入口', () => {
  const w = readyWorld()
  w.finance.balance = 2000000
  accrueDailyFinance(w)
  expect(w.finance.pendingExpenses).toBe(0)
  expect(careerAction(w, { type: 'buyCar' } as never)).toBeNull()
})
