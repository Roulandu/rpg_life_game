import { expect, it } from 'vitest'
import { summarizeFlows, weeklyFlows } from '../../src/domain/cashFlow'
import { readyWorld } from '../fixtures/matchday'

it('分项舍入不新增一便士，税已在支出中', () => {
  const { finance } = readyWorld()
  Object.assign(finance, { pendingIncome: 100.51, pendingExpenses: 40.49, pendingTax: 9.6,
    pendingSplit: { staff: 3.7, sponsorship: 6.6, priorIncome: 0, priorExpense: 0 } })
  const parts = weeklyFlows(finance)
  expect(parts).toMatchObject({ staff: 4, sponsorship: 7, salary: 94, otherExpense: 26, tax: 10 })
  expect(summarizeFlows(parts)).toEqual({ income: 101, expense: 40, tax: 10 })
})