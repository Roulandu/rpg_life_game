import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV56 } from '../fixtures/saveV56'

it('v56 升级不自动创招，重复迁移保留招牌，拒绝伪造次数和未知动作', () => {
  const w = importWorld(exportWorld(saveV56()))
  expect(w.office!.signature).toEqual({})
  const first = 'mv_rainbow'
  const second = 'mv_chip_over_keeper'
  w.players[w.playerId].moves = [first, second].map(moveId => ({ moveId, level: 1, progress: 0 }))
  careerAction(w, { type: 'designSignature', name: '星河倒挂', first, second })
  const d = structuredClone(w.office!.signature!.design!)
  careerSteps.find(s => s.from === 57)!.run(w)
  expect(importWorld(exportWorld(w)).office!.signature!.design).toEqual(d)
  for (const patch of [{ first: second }, { first: 'fake' }, { goals: 4 }, { season: w.season + 1 }]) {
    w.office!.signature!.design = { ...d, ...patch }
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.signature
  expect(() => importWorld(exportWorld(w))).toThrow()
})
