import { expect, it } from 'vitest'
import { validRival } from '../../src/domain/rival'
import { readyWorld } from '../fixtures/matchday'

it('没有败战不能约战复仇，没有胜场不能伪造复仇成功', () => {
  const w = readyWorld()
  const r = w.office!.rival!
  r.arc = { state: 'rematch', seen: ['game'] }
  expect(validRival(w)).toBe(false)
  r.losses = 1
  expect(validRival(w)).toBe(true)
  r.arc.state = 'avenged'
  expect(validRival(w)).toBe(false)
})
