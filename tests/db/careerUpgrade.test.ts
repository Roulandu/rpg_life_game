import { expect, it } from 'vitest'
import { migrateWorld } from '../../src/db/migrate'
import { exportWorld, importWorld } from '../../src/db'
import { postWeeklyLedger } from '../../src/engine/financeDaily'
import { legacyCareer } from '../fixtures/saveV13'

it.each([13, 14] as const)('回归: v%i 负余额迁移保留净额，可往返且只还一次欠款', version => {
  const old = legacyCareer(version)
  const next = migrateWorld(old)
  expect(next.retiredPlayers).toEqual({})
  expect(next.finance).toMatchObject({ balance: 0, debt: 42000 })
  expect(migrateWorld(next)).toEqual(next)
  expect(importWorld(exportWorld(next))).toEqual(next)
  next.finance.pendingIncome = 32000
  postWeeklyLedger(next)
  expect(next.finance).toMatchObject({ balance: 0, debt: 10000 })
  next.finance.pendingIncome = 50000
  postWeeklyLedger(next)
  expect(next.finance).toMatchObject({ balance: 40000, debt: 0 })
  next.finance.pendingExpenses = 45000
  postWeeklyLedger(next)
  expect(next.finance).toMatchObject({ balance: 0, debt: 5000 })
})
