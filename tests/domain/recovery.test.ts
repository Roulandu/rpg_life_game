import { expect, it } from 'vitest'
import { timedDefense, touchTarget } from '../../src/domain/duel'
import { academyTrial } from '../../src/domain/academy'

it('回归: 新旧防守输入区分第二步回防、反抢和出球', () => {
  const old = { ...academyTrial(2, 'shield', true), id:'km:defense:close:one' }
  const fresh = { ...old, id:'km:defense:close:retry:one' }
  expect(timedDefense(old, 'seq:2:recover')).toBe(false)
  expect(timedDefense(fresh, 'seq:2:recover')).toBe(true)
  expect(timedDefense(fresh, 'seq:2:press')).toBe(true)
  expect(timedDefense(fresh, 'seq:2:launch')).toBe(false)
  expect(touchTarget(fresh, 'seq:2:recover')).toEqual(touchTarget(fresh, 'seq:2:press'))
})
