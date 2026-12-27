import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV54 } from '../fixtures/saveV54'

it('v54 默认关闭，不虚构伴侣，幂等迁移、往返以及异常家庭拦截', () => {
  const w = importWorld(exportWorld(saveV54()))
  const d = w.office!.family!
  expect(d.romance).toBe(false)
  expect(d.partner).toBeUndefined()
  careerAction(w, { type: 'familyLife', id: 'visit' })
  const before = structuredClone(d)
  careerSteps.find(s => s.from === 55)!.run(w)
  expect(importWorld(exportWorld(w)).office!.family).toEqual(before)
  for (const invalid of [{ home: 'XXX' }, { visits: -1 }, { romance: true }, { retirement: 'home' }]) {
    w.office!.family = { ...before, ...invalid } as typeof d
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.family
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('子女身份与成年时点必须能由家人履历核对，异常原档不写回', () => {
  const w = importWorld(exportWorld(saveV54()))
  const p = w.players[w.playerId]
  p.age = 19
  p.birthYear = w.season - 19
  careerAction(w, { type: 'familyLife', id: 'enable' })
  careerAction(w, { type: 'familyLife', id: 'meet' })
  w.office!.family!.partner!.since -= 2
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.office!.family!.partner!.since += 2
  w.office!.family!.children.push({ id: 'unknown', name: '小禾', birth: w.season, joined: 0 })
  expect(() => importWorld(exportWorld(w))).toThrow()
  const old = saveV54()
  delete old.office
  expect(() => importWorld(exportWorld(old))).toThrow()
  expect(old.version).toBe(54)
})
