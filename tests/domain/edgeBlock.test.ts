import {it,expect} from 'vitest'
import {controlWindow,manualChoice} from '../../src/domain/duel'
import {academyTrial} from '../../src/domain'

it.each([-4,-1,1,4,5])('最后一人方向正确但偏差 %i 格，区分挡出底线和完全失位',gap=>{
  const m={...academyTrial(2,'shield',true),id:'km:defense:track:line:edge:craft:tempo:82'}
  const o={...m.options[0],id:'kick:1:block'}
  const {run,timing,radius}=controlWindow(m,o.id)
  const t=timing+gap+Math.sign(gap)*(radius+3)
  const take=(ok:boolean)=>manualChoice(m,o,o.id+'@'+((run==='左')===ok?30:70)+',57,65,'+t+',51',false)
  expect(take(true)?.successChance).toBe(Number(gap!==5))
  if(gap!==5)expect(take(true)?.labelZh).toContain('挡出底线')
  expect(take(false)?.successChance).toBe(0)
})
