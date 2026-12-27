import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV55 } from '../fixtures/saveV55'

it('v55 不会自动签约，形象迁移幂等，拒绝虚构费用和未来冷却', () => {
  const w = importWorld(exportWorld(saveV55()))
  const d = w.office!.fame!
  expect(d.route).toBeUndefined()
  expect(d.privacy).toBe(100)
  careerAction(w, { type: 'fame', id: 'star' })
  const data = structuredClone(d)
  careerSteps.find(s => s.from === 56)!.run(w)
  expect(importWorld(exportWorld(w)).office!.fame).toEqual(data)
  for (const patch of [{ privacy: 110 }, { changed: 999999 }, { duty: { due: 1, fee: 123456789 } }, { route: 'quiet' }]) {
    w.office!.fame = Object.assign(structuredClone(data), patch)
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.fame
  expect(() => importWorld(exportWorld(w))).toThrow()
  const old = saveV55()
  delete old.office
  expect(() => importWorld(exportWorld(old))).toThrow()
  expect(old.version).toBe(55)
})
