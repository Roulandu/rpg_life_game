import {it,expect} from 'vitest'
import {passLane,readPass} from '../../src/domain/lanes'
import {academyTrial} from '../../src/domain'

it.each([-1,1])('贴身盯人 %s 不影响开局传递，末传重放保持原方向',side=>{
  const m={...academyTrial(1,'ice',true),id:'km:read:lanes:finish:wing:cinema:mark'+(side<0?'L':'R')+':72'}
  expect(passLane(m,'seq:1:link',30).mark).toBe(0)
  const aim={x:50+side*26,y:42,timing:75,power:58,curve:50}
  const id='seq:2:square@'+Object.values(aim).join(',')
  expect(passLane(m,id,75).mark).toBe(side)
  expect(readPass(m,m.options[0],id,aim).successChance).toBe(0)
  expect(readPass(m,m.options[0],id,{...aim,x:100-aim.x}).successChance).toBe(1)
})
