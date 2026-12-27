import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { saveV41 } from '../fixtures/saveV41'

it('v41 不追算打法，重复迁移保留已有观察，拒绝重复、越界与超长样本', () => {
  const w = importWorld(exportWorld(saveV41()))
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  expect(w.office!.scouting).toEqual([])
  const list = w.office!.scouting!
  list.push({ match: '2026:a', shots: 2, passes: 1 })
  careerSteps.find(s => s.from === 42)!.run(w)
  expect(w.office!.scouting).toEqual(list)
  expect(importWorld(exportWorld(w))).toEqual(w)
  list.push(list[0])
  expect(() => importWorld(exportWorld(w))).toThrow()
  list.pop()
  list[0].shots = -1
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.office!.scouting = Array.from({ length: 6 }, (_, i) => ({ match: 'm' + i, shots: 0, passes: 1 }))
  expect(() => importWorld(exportWorld(w))).toThrow()
})
