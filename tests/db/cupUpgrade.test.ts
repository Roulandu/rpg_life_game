import { expect, it } from 'vitest'
import { migrateWorld } from '../../src/db/migrate'
import { exportWorld, importWorld } from '../../src/db'
import { endSeason, playDay } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('回归: v15 在下一赛季启用杯赛，不在旧赛历补算', () => {
  const legacy = readyWorld()
  legacy.version = 15
  delete legacy.cupStartSeason
  const w = migrateWorld(legacy)
  expect(w.cupStartSeason).toBe(legacy.season + 1)
  expect(migrateWorld(w)).toEqual(w)
  expect(importWorld(exportWorld(w))).toEqual(w)
  playDay(w, { autoResolve: true })
  expect(Object.keys(w.fixtures)).toHaveLength(760)
  w.day = 1
  endSeason(w)
  playDay(w, { autoResolve: true })
  expect(Object.values(w.fixtures).filter(f => f.competitionId === 'cup:ENG')).toHaveLength(8)
})
