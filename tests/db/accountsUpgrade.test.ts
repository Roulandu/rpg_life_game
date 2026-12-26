import { expect, it } from 'vitest'
import { migrateWorld } from '../../src/db/migrate'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('v18 的旧余额、员工和本周待付保留，不猜测过去月份', () => {
  const w = readyWorld()
  w.version = 18
  w.finance.pendingExpenses = 128
  delete w.finance.statements
  const updated = migrateWorld(w)
  expect(updated.finance.statements).toEqual([])
  expect(updated.finance.pendingExpenses).toBe(128)
  expect(updated.finance.balance).toBe(w.finance.balance)
  expect(migrateWorld(updated)).toBe(updated)
  expect(importWorld(exportWorld(updated))).toEqual(updated)
})
