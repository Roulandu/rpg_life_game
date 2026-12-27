import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { createSuccessor } from '../../src/world'
import { TEST_NOW } from '../fixtures/career'
import { saveV60, parent, heir } from '../fixtures/saveV60'

it('v60 无虚构前代，重复升级保留历史，拒绝身份冒用、顺序错误及缺失档案', () => {
  expect(importWorld(exportWorld(saveV60())).office!.heritage).toEqual({ ancestors: [] })
  const w = createSuccessor(parent(), heir, TEST_NOW)
  const d = structuredClone(w.office!.heritage!)
  careerSteps.find(s => s.from === 61)!.run(w)
  expect(importWorld(exportWorld(w)).office!.heritage).toEqual(d)
  for (const patch of [{ id: w.playerId }, { name: '冒名' }, { season: w.season }, { id: '不存在' }, { goals: -2 }]) {
    w.office!.heritage = { ...d, ancestors: [{ ...d.ancestors[0], ...patch }] }
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.heritage
  expect(() => importWorld(exportWorld(w))).toThrow()
})
