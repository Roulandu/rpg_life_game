import { careerSteps } from '../../src/db/migrateCareer'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { migrateWorld } from '../../src/db/migrate'

it('v67 赛中档不虚构试训或战术承诺，二次加载幂等', () => {
  const raw = gunzipSync(readFileSync('tests/fixtures/match-v67.json.gz')).toString()
  const w = importWorld(raw)
  expect(careerSteps.some(s => s.from === 68)).toBe(true)
  expect(w.version).toBe(68)
  expect(w.office!.pitch).toEqual({ mode: 'assist', memories: [] })
  expect(w.lastMatch).toEqual(JSON.parse(raw).world.lastMatch)
  expect(migrateWorld(w)).toEqual(w)
  expect(importWorld(exportWorld(w))).toEqual(w)
})
