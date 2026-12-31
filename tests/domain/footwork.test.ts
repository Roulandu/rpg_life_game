import {it, expect} from 'vitest'
import {academyTrial,manualChoice} from '../../src/domain'
import {markerAt} from '../../src/domain/footwork'

it('变向以虚晃、补位和最终趟球为准，进错半边被断，夹击可以穿中路',()=>{
  const m={...academyTrial(2,'burst',false),id:'km:read:carry:lanes:craft:2'}
  const id='seq:1:solo'
  const option={...m.options[0],id}
  const mark=markerAt(m,55,20)
  const play=(x:number)=>manualChoice(m,option,id+'@'+x+',31,65,55,20',false)!
  expect(play(mark.side<0?22:78).successChance).toBe(0)
  expect(play(mark.side<0?78:22).successChance).toBe(1)
  expect(play(50).successChance).toBe(0)
  m.pressureRead=true
  expect(play(50).successChance).toBe(1)
  expect(play(22).successChance).toBe(0)
})
