import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { migrateWorld } from '../../src/db/migrate'
import { careerSteps } from '../../src/db/migrateCareer'
import { startChallenge } from '../../src/engine'
import { saveV52 } from '../fixtures/saveV52'

it('v52 不补虚构挑战，幂等迁移保留挑战，拒绝缺项、错误剧本和未来起点', () => {
  const w = importWorld(exportWorld(saveV52()))
  expect(w.office!.challenges).toEqual({})
  startChallenge(w, 'dance')
  const data = structuredClone(w.office!.challenges!)
  careerSteps.find(s => s.from === 53)!.run(w)
  expect(importWorld(exportWorld(w)).office!.challenges).toEqual(data)
  for (const patch of [{ id: 'ghost' }, { season: w.season + 1 }, { status: 'won' }, { initialCash: -1 }]) {
    w.office!.challenges = structuredClone(data)
    Object.assign(w.office!.challenges.current!, patch)
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.challenges
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it.each([39, 48, 52])('v%i 缺失职业记录时不伪造挑战，不写回半成品', version => {
  const old = saveV52()
  old.version = version
  delete old.office
  const backup = exportWorld(old)
  expect(() => migrateWorld(old)).toThrow()
  expect(() => importWorld(backup)).toThrow()
  expect(old.version).toBe(version)
  expect(old.office).toBeUndefined()
  expect(JSON.parse(exportWorld(old)).world).toEqual(JSON.parse(backup).world)
})
