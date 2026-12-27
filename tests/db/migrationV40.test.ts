import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { saveV39 } from '../fixtures/saveV39'

it('v39 以现役名单建立唯一宿敌，保留球员和进度，不臆造历史', () => {
  const old = saveV39()
  const w = importWorld(exportWorld(old))
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  expect(w.office!.rival).toMatchObject({ wins: 0, losses: 0, draws: 0, national: 0, together: 0, honors: [] })
  expect(w.players).toEqual(old.players)
  expect(importWorld(exportWorld(w))).toEqual(w)
})

it('拒绝指向玩家本身、伪造退役和失联的宿敌档案', () => {
  const w = importWorld(exportWorld(saveV39()))
  const r = w.office!.rival!
  expect(r).toBeDefined()
  r.retired = w.season
  expect(() => importWorld(exportWorld(w))).toThrow()
  delete r.retired
  for (const id of [w.playerId, 'missing']) {
    r.id = id
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
})

it('单独重复执行 v40 迁移不重选宿敌或清空交锋', () => {
  const w = saveV39()
  const step = careerSteps.find(s => s.from === 40)!
  step.run(w)
  const r = w.office!.rival!
  r.wins = 3
  step.run(w)
  expect(w.office!.rival!.id).toBe(r.id)
  expect(w.office!.rival!.wins).toBe(3)
})
