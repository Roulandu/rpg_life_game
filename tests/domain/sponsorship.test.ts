import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'
import { exportWorld, importWorld } from '../../src/db'

it.each([0, -10, 0.1])('拒绝非法代言周薪 %s', weekly => {
  const w = readyWorld()
  w.finance.sponsorships.push({ name: '测试', weekly, endSeason: w.season })
  expect(() => importWorld(exportWorld(w))).toThrow()
})
