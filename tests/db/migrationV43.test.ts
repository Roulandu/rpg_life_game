import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { saveV42 } from '../fixtures/saveV42'

it('v42 原教练和信任不变，计划迁移幂等，拒绝假教练、重复及越界进度', () => {
  const old = saveV42()
  const w = importWorld(exportWorld(old))
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  expect(w.office!.coaching).toEqual({ plans: [], changes: [] })
  expect(w.relationships).toEqual(old.relationships)
  const id = w.clubs[w.clubId].coach.id
  careerAction(w, { type: 'coachPlan', id })
  careerSteps.find(s => s.from === 43)!.run(w)
  const plans = w.office!.coaching!.plans
  expect(plans[0].id).toBe(id)
  expect(importWorld(exportWorld(w))).toEqual(w)
  plans.push(plans[0])
  expect(() => importWorld(exportWorld(w))).toThrow()
  plans.pop()
  plans[0].lessons = 7
  expect(() => importWorld(exportWorld(w))).toThrow()
  plans[0].lessons = 0
  plans[0].id = 'unknown'
  expect(() => importWorld(exportWorld(w))).toThrow()
})
