import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { migrateWorld } from '../../src/db/migrate'
import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'

it('v65 迁移只保留可信旧记录，赛中继续不冒认历史首次', () => {
  const raw = gunzipSync(readFileSync('tests/fixtures/match-v65.json.gz')).toString()
  const w = importWorld(raw)
  expect(careerSteps.some(s => s.from === 66)).toBe(true)
  expect(w.lastMatch).toEqual(JSON.parse(raw).world.lastMatch)
  expect(migrateWorld(w)).toEqual(w)
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  expect(w.office!.chronicle!.games![0].tags.join('')).not.toContain('首次')
  expect(importWorld(exportWorld(w))).toEqual(w)
})
