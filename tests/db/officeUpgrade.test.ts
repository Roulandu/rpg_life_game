import { expect, it } from 'vitest'
import { migrateWorld } from '../../src/db/migrate'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('v16 升级保留原合同，空白职业记录幂等往返', () => {
  const legacy = readyWorld()
  legacy.version = 16
  delete legacy.office
  const w = migrateWorld(legacy)
  expect(w.office?.memories).toEqual([])
  expect(w.players[w.playerId].contract).toEqual(legacy.players[legacy.playerId].contract)
  expect(migrateWorld(w)).toEqual(w)
  expect(importWorld(exportWorld(w))).toEqual(w)
})

it('回归: 当前版本拒绝缺少职业记录、负现金或指向不存在母队的租借', () => {
  const w = readyWorld()
  w.office!.loan = { parent: 'missing', until: w.season }
  expect(() => importWorld(exportWorld(w))).toThrow(/母队/)
  delete w.office!.loan
  w.finance.balance = -1
  expect(() => importWorld(exportWorld(w))).toThrow(/现金/)
  w.finance.balance = 0
  delete w.office
  expect(() => importWorld(exportWorld(w))).toThrow(/职业/)
})
