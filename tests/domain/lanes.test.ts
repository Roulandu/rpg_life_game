import { it, expect } from 'vitest'
import { lanePass, passLane } from '../../src/domain/lanes'
import { academyTrial } from '../../src/domain/academy'

it('传球输入与回看共用封堵位置，旧回放不补写新规则', () => {
  const old = academyTrial(1, 'vision', false)
  const m = { ...old, id:'km:read:lanes:1' }
  const id = 'seq:1:split'
  expect(lanePass(old,id)).toBe(false)
  expect(lanePass(m,id)).toBe(true)
  expect(passLane(m,id,0).side).not.toBe(passLane(m,id,100).side)
  expect(passLane(m,id+'@24,42,58,71,50',71)).toEqual(passLane(m,id,71))
})
