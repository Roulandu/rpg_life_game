import { expect, it } from 'vitest'
import { fameOptions } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('初始两条路线自愿选择，退役与直播不开放', () => {
  const w = readyWorld()
  expect(fameOptions(w)).toEqual(['quiet', 'star'])
  w.retired = true
  expect(fameOptions(w)).toEqual([])
  w.retired = false
  w.pendingDayPlan = { ...w.weekPlan, fixtureId: null }
  expect(fameOptions(w)).toEqual([])
})
