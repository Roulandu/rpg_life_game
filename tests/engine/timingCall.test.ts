import {expect,it} from 'vitest'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {outcomeText} from '../../src/engine/keyMomentNarrative'
it.each([[1,'起跳早了'],[100,'起跳晚了']] as const)('头球解说使用实际输入 %s', (beat,text)=>{
  const m:KeyMoment={...academyTrial(2,'shield',true),kind:'headerDuel',id:'km:air:defend:km:lanes:craft:tempo:wing:cinema:2'}
  const option={...m.options[0],id:'holdUp@31,57,65,'+beat+',50'}
  expect(outcomeText(m,option,false,'林远')).toContain(text)
})
