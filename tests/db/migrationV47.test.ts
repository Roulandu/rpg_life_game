import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { saveV46 } from '../fixtures/saveV46'

it('v46 从空计数升级，幂等保留已选次数并拒绝负数', () => {
  const w = importWorld(exportWorld(saveV46()))
  expect(w.office!.celebrations).toEqual({ passion: 0, quiet: 0, partner: 0, respect: 0 })
  w.office!.celebrations!.quiet = 2
  careerSteps.find(s => s.from === 47)!.run(w)
  expect(importWorld(exportWorld(w)).office!.celebrations!.quiet).toBe(2)
  w.office!.celebrations!.quiet = -1
  expect(() => importWorld(exportWorld(w))).toThrow()
})
