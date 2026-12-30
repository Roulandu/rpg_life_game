import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'

it.each(['fame', 'sponsor', 'exposure'])('初始职业档案不生成 %s', key => {
  const w = readyWorld()
  expect(w.office).not.toHaveProperty(key)
  expect(w.office?.heritage?.ancestors).toEqual([])
})
