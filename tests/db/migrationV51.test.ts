import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { endSeason } from '../../src/engine'
import { saveV50, starSeason } from '../fixtures/saveV50'

it('v50 迁移不补评，幂等保留真榜，拒绝重复、未来、换序与篡改分值', () => {
  expect(importWorld(exportWorld(saveV50())).office!.goldenBalls).toEqual([])
  const w = starSeason()
  endSeason(w)
  careerSteps.find(s => s.from === 51)!.run(w)
  const years = w.office!.goldenBalls!
  expect(importWorld(exportWorld(w)).office!.goldenBalls).toHaveLength(1)
  const year = structuredClone(years[0])
  function reject() {
    expect(() => importWorld(exportWorld(w))).toThrow()
    w.office!.goldenBalls = [structuredClone(year)]
  }
  years.push(year)
  reject()
  w.office!.goldenBalls![0].ranking.reverse()
  reject()
  w.office!.goldenBalls![0].ranking[1].id = year.ranking[0].id
  reject()
  w.office!.goldenBalls![0].ranking[0].score++
  reject()
  w.office!.goldenBalls![0].season++
  reject()
  delete w.office!.goldenBalls
  expect(() => importWorld(exportWorld(w))).toThrow()
})
