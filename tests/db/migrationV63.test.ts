import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { migrateWorld } from '../../src/db/migrate'
import { sequenceView, CURRENT_SAVE_VERSION } from '../../src/domain'
import { resolveKeyMoment } from '../../src/engine'

it('v62 赛中原档沿用已锁定的触球规则，迁移幂等，续踢后再导入', () => {
  const raw = gunzipSync(readFileSync('tests/fixtures/match-v62.json.gz')).toString()
  expect(JSON.parse(raw).saveVersion).toBe(62)
  const w = importWorld(raw)
  expect(careerSteps.find(step => step.from === 63)).toBeDefined()
  expect(w.lastMatch?.keyMoments?.[0].duel?.legacy).toBe(true)
  expect(w.version).toBeGreaterThan(62)
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  expect(migrateWorld(w)).toEqual(w)
  const m = w.lastMatch!.keyMoments![0]
  expect(m.sequence).toEqual(['seq:1:dribble@25,53'])
  expect(sequenceView(m)?.charged).toBe(true)
  expect(resolveKeyMoment(w, m.id, 'seq:2:shoot')).toBeTruthy()
  expect(importWorld(exportWorld(w))).toEqual(w)
})
