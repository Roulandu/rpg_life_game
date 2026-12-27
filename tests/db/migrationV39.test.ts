import { expect, it } from 'vitest'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { exportWorld, importWorld } from '../../src/db'
import { saveV38 } from '../fixtures/saveV38'

it('v38 保留原生特质与现场，旧比赛不追溯，档案可反复迁移导入', () => {
  const w = saveV38()
  const migrated = importWorld(exportWorld(w))
  expect(migrated.version).toBe(CURRENT_SAVE_VERSION)
  expect(migrated.players[w.playerId].traits).toEqual(w.players[w.playerId].traits)
  expect(migrated.lastMatch).toEqual(w.lastMatch)
  expect(migrated.office!.behavior!.appearances).toBe(0)
  expect(importWorld(exportWorld(migrated))).toEqual(migrated)
})

it('新档拒绝越界经验、排斥特质并存和缺失的个人档案', () => {
  const w = importWorld(exportWorld(saveV38()))
  const b = w.office!.behavior!
  expect(b).toBeDefined()
  for (const illegal of [-1, 19, 3.5]) {
    b.points.solo = illegal
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  b.points.solo = 6
  b.points.creator = 6
  expect(() => importWorld(exportWorld(w))).toThrow()
  delete w.office!.behavior
  expect(() => importWorld(exportWorld(w))).toThrow()
})
