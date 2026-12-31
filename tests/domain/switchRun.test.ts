import {it,expect} from 'vitest'
import {passLane} from '../../src/domain/lanes'
import {academyTrial} from '../../src/domain'

it('跟防上轮右路进球者移动，交换后在左路被盯，首脚不换位',()=>{
  const m={...academyTrial(1,'ice',true),id:'km:read:lanes:finish:wing:cinema:markR:exchange:72'}
  expect(passLane(m,'seq:2:square',0).mark).toBe(1)
  expect(passLane(m,'seq:2:square',88).mark).toBe(-1)
  expect(passLane(m,'seq:2:square',88).swapped).toBe(true)
  expect(passLane(m,'seq:1:link',88).swapped).toBe(false)
  expect(passLane({...m,id:m.id.replace('exchange:','')},'seq:2:square',88).mark).toBe(1)
})
