import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { saveV44 } from '../fixtures/saveV44'

it('v44 补全当前名册，重复迁移不重置选定号码，拒绝重复、缺漏与外队持有人', () => {
  const w = importWorld(exportWorld(saveV44()))
  const reg = w.office!.shirts!
  const ids = w.clubs[w.clubId].squadIds
  expect(Object.keys(reg.byId).sort()).toEqual([...ids].sort())
  reg.byId[w.playerId] = 77
  careerSteps.find(s => s.from === 45)!.run(w)
  expect(importWorld(exportWorld(w)).office!.shirts!.byId[w.playerId]).toBe(77)
  for (const n of [0, 100, reg.byId[ids[0]]]) {
    reg.byId[w.playerId] = n
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete reg.byId[w.playerId]
  expect(() => importWorld(exportWorld(w))).toThrow()
  reg.byId['former'] = 77
  expect(() => importWorld(exportWorld(w))).toThrow()
})
