import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { migrateWorld } from '../../src/db/migrate'

it('v66 不补发巅峰奖励或编造前代招式', () => {
  const raw = gunzipSync(readFileSync('tests/fixtures/match-v66.json.gz')).toString()
  const w = importWorld(raw)
  expect(careerSteps.some(s => s.from === 67)).toBe(true)
  expect(w.lastMatch).toEqual(JSON.parse(raw).world.lastMatch)
  expect(w.office!.prime).toEqual([])
  expect(migrateWorld(w)).toEqual(w)
  expect(importWorld(exportWorld(w))).toEqual(w)
  const claim = { season: w.season, route: 'home' as const }
  w.office!.prime = [claim, claim]
  expect(() => importWorld(exportWorld(w))).toThrow()
})
