import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { advanceWeek } from '../../src/engine/turn'
import { PLAN, readyWorld } from '../fixtures/matchday'
import { saveV45 } from '../fixtures/saveV45'

it('v45 不追溯外号，幂等保留实绩，拒绝重名、未来或与证据不符的外号', () => {
  expect(importWorld(exportWorld(saveV45())).office!.nicknames).toEqual([])
  const w = advanceWeek(readyWorld(4), PLAN).world
  careerSteps.find(s => s.from === 46)!.run(w)
  const rows = w.office!.nicknames!
  expect(importWorld(exportWorld(w)).office!.nicknames).toHaveLength(1)
  rows.push(structuredClone(rows[0]))
  expect(() => importWorld(exportWorld(w))).toThrow()
  rows.pop()
  rows[0].first.season++
  expect(() => importWorld(exportWorld(w))).toThrow()
  rows[0].first.season--
  rows[0].first.goals = [63]
  expect(() => importWorld(exportWorld(w))).toThrow()
})
