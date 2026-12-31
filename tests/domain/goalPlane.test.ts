import {expect,it} from 'vitest'
import {academyTrial,manualChoice,type KeyMoment} from '../../src/domain'
import {goalPlane} from '../../src/domain/goalPlane'
it('判断横向和高度，扑同一侧但没够到高度也会失球',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:close:line:craft:tempo:glove:81',kind:'save'}
  m.duel!.field!.role='GK'
  const o={...m.options[0],id:'kick:1:block'}
  const {x,y}=goalPlane(m)
  const take=(a:number,b:number)=>manualChoice(m,o,o.id+'@'+[a,b,65,80,62].join(','),false)
  expect(take(x,y)?.successChance).toBe(1)
  expect(take(x,100-y)?.successChance).toBe(0)
  expect(take(100-x,y)?.successChance).toBe(0)
})
