import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV53 } from '../fixtures/saveV53'

it('v53 无中生有的试踢记录不予回填，二次迁移不丢学习进度，伪造直播和分钟拒绝', () => {
  const w = importWorld(exportWorld(saveV53()))
  expect(w.office!.retraining).toEqual({ known: [], trials: [], changes: [] })
  careerAction(w, { type: 'learnPosition', position: 'CB' })
  const data = structuredClone(w.office!.retraining!)
  careerSteps.find(s => s.from === 54)!.run(w)
  expect(importWorld(exportWorld(w)).office!.retraining).toEqual(data)
  for (const fake of [{ to: 'CM' }, { minutes: 90 }, { points: 100 }, { fixture: 'bad' }, { from: 'LB' }]) {
    w.office!.retraining = structuredClone(data)
    Object.assign(w.office!.retraining.plan!, fake)
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.retraining
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('没有转型历史不能伪造已知位置或提前申请，非法旧档不写回', () => {
  const w = importWorld(exportWorld(saveV53()))
  w.office!.retraining!.known = ['CM', 'GK']
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.office!.retraining!.known = []
  careerAction(w, { type: 'learnPosition', position: 'DM' })
  w.office!.retraining!.plan!.requested = true
  expect(() => importWorld(exportWorld(w))).toThrow()
  const old = saveV53()
  delete old.office
  expect(() => importWorld(exportWorld(old))).toThrow()
  expect(old.version).toBe(53)
})
