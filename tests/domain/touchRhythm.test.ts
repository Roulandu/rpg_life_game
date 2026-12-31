import {it,expect} from 'vitest'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {controlWindow} from '../../src/domain/duel'

it('看跑动节奏判定，连续射门不复用固定两个时机，重载可复算',()=>{
  const stamps=new Set<number>()
  for(let i=0;i<15;i++) {
    const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:retry:lanes:craft:tempo:'+i,minute:i*4+1}
    const t=controlWindow(m,'seq:1:block')
    expect(t).toEqual(controlWindow(structuredClone(m),'seq:1:block'))
    expect(t.timing).toBeGreaterThanOrEqual(29)
    expect(t.timing).toBeLessThanOrEqual(80)
    stamps.add(t.timing)
    const legacy=controlWindow({...m,id:m.id.replace(':tempo:',':')},'seq:1:block')
    expect(legacy.timing).toBe(40)
  }
  expect(stamps.size).toBeGreaterThan(7)
})