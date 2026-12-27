import { expect, it } from 'vitest'
import { positionGoal } from '../../src/domain'

it('同线、跨线、门将的训练门槛不同', () => {
  expect(positionGoal('CM', 'DM')).toBe(8)
  expect(positionGoal('CM', 'ST')).toBe(12)
  expect(positionGoal('ST', 'GK')).toBe(24)
  expect(positionGoal('GK', 'CB')).toBe(24)
})
