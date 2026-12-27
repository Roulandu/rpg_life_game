import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { museumItems } from '../../src/domain'
import { saveV47 } from '../fixtures/saveV47'

it('v47 沿用旧荣誉，重复迁移保留选择，对虚构、缺失及未来引用拒绝导入', () => {
  const old = saveV47()
  const w = importWorld(exportWorld(old))
  expect(w.seasonSummaries).toEqual(old.seasonSummaries)
  expect(w.office!.museum).toEqual({})
  const id = museumItems(w)[0].id
  w.office!.museum = { featured: id, season: w.season }
  careerSteps.find(s => s.from === 48)!.run(w)
  expect(importWorld(exportWorld(w)).office!.museum?.featured).toBe(id)
  for (const bad of [{ featured: 'fake', season: w.season }, { featured: id }, { featured: id, season: w.season + 1 }]) {
    w.office!.museum = bad
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
})
