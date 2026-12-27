import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { saveV40 } from '../fixtures/saveV40'

it('v40 补空搭档列表，保留宿敌，迁移幂等，拒绝重复及失联编号', () => {
  const old = saveV40()
  const w = importWorld(exportWorld(old))
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  expect(w.office!.duo).toEqual({ pairs: [] })
  expect(w.office!.rival).toEqual(old.office!.rival)
  const id = w.clubs[w.clubId].squadIds.find(i => i !== w.playerId && w.players[i].position === 'ST')!
  careerAction(w, { type: 'partner', id })
  careerSteps.find(s => s.from === 41)!.run(w)
  const d = w.office!.duo!
  expect(d.active).toBe(id)
  expect(importWorld(exportWorld(w))).toEqual(w)
  d.pairs.push(d.pairs[0])
  expect(() => importWorld(exportWorld(w))).toThrow()
  d.pairs.pop()
  d.active = d.pairs[0].id = 'missing'
  expect(() => importWorld(exportWorld(w))).toThrow()
})
