import { expect, it } from 'vitest'
import { migrateWorld } from '../../src/db/migrate'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'

it('v17 生涯推迟国际比赛至下季，重复迁移和导入不补赛', () => {
  const old = readyWorld()
  old.version = 17
  delete old.international
  const w = migrateWorld(old)
  expect(w.international?.start).toBe(old.season + 1)
  expect(w.international?.matches).toEqual([])
  expect(w.fixtures).toEqual(old.fixtures)
  expect(migrateWorld(w)).toBe(w)
  expect(importWorld(exportWorld(w))).toEqual(w)
})
