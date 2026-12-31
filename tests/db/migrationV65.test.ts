import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { migrateWorld } from '../../src/db/migrate'
import { careerSteps } from '../../src/db/migrateCareer'

it('v64 不把旧进度推断为待复仇，保留原赛中快照和身份', () => {
  const raw = gunzipSync(readFileSync('tests/fixtures/match-v64.json.gz')).toString()
  const w = importWorld(raw)
  expect(careerSteps.some(s => s.from === 65)).toBe(true)
  expect(w.office!.rival!.arc).toEqual({ seen: [], state: 'open' })
  expect(w.lastMatch).toEqual(JSON.parse(raw).world.lastMatch)
  expect(migrateWorld(w)).toEqual(w)
  expect(importWorld(exportWorld(w))).toEqual(w)
  w.office!.rival!.arc!.seen = ['one', 'one']
  expect(() => importWorld(exportWorld(w))).toThrow()
})
