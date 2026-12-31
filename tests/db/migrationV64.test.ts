import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { migrateWorld } from '../../src/db/migrate'
import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'

it('v63 保留赛中快照，不凭空增加后天高光，迁移幂等可继续比赛', () => {
  const raw = gunzipSync(readFileSync('tests/fixtures/match-v63.json.gz')).toString()
  const w = importWorld(raw)
  expect(careerSteps.some(s => s.from === 64)).toBe(true)
  expect(w.office?.growth?.stars).toBe(0)
  expect(w.lastMatch).toEqual(JSON.parse(raw).world.lastMatch)
  expect(migrateWorld(w)).toEqual(w)
  autoResolveKeyMoments(w)
  expect(finalizeMatchday(w)?.status).toBe('final')
  expect(importWorld(exportWorld(w))).toEqual(w)
  w.office!.growth!.stars = -1
  expect(() => importWorld(exportWorld(w))).toThrow()
})
