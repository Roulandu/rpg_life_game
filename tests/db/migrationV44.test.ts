import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { saveV43 } from '../fixtures/saveV43'

it('v43 从空带队记录升级，保留已有记录，拒绝超额分钟和非队长职责', () => {
  const old = saveV43()
  const w = importWorld(exportWorld(old))
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  const record = w.office!.captaincy!
  expect(record).toEqual({ apps: 0, games: 0, minutes: 0 })
  record.apps = 4
  record.minutes = 30
  record.games = 1
  careerSteps.find(s => s.from === 44)!.run(w)
  expect(importWorld(exportWorld(w)).office!.captaincy?.minutes).toBe(30)
  record.minutes = 91
  expect(() => importWorld(exportWorld(w))).toThrow()
  record.minutes = 30
  record.duty = 'rally'
  expect(() => importWorld(exportWorld(w))).toThrow()
})
