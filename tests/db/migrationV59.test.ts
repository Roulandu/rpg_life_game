import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV58 } from '../fixtures/saveV58'
import { decorated } from '../fixtures/legendWall'

it('v58 不自动授予传奇，迁移幂等，拒绝重复身份、重复封号和非法号码', () => {
  const w = importWorld(exportWorld(saveV58()))
  expect(w.office!.wall).toEqual([])
  w.retired = true
  w.seasonSummaries = decorated().seasonSummaries
  w.players[w.playerId].reputation.fanbase = 90
  careerAction(w, { type: 'legend', id: 'join' })
  careerAction(w, { type: 'legend', id: 'seal' })
  const d = structuredClone(w.office!.wall![0])
  careerSteps.find(s => s.from === 59)!.run(w)
  expect(importWorld(exportWorld(w)).office!.wall).toEqual([d])
  for (const rows of [[d, d], [d, { ...d, player: 'other' }], [{ ...d, number: 100 }], [{ ...d, apps: 1 }]]) {
    w.office!.wall = rows
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  delete w.office!.wall
  expect(() => importWorld(exportWorld(w))).toThrow()
})
