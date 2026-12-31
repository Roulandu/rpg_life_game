import {expect,it} from 'vitest'
import {academyTrial,manualChoice,controlWindow,touchTarget,sequenceView,type KeyMoment} from '../../src/domain'
it('防守卡住来球一侧迫使中锋绕行，漏掉内线则需要更早起跳',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'headerDuel',id:'km:air:defend:km:lanes:craft:wing:readback:2'}
  const o=sequenceView(m)!.options[0]
  const target=touchTarget(m,o.id)
  const aim=(power:number)=>manualChoice(m,o,o.id+'@'+[target.x,57,power,controlWindow(m,o.id).timing+target.radius+3,50].join(','),false)
  const attempts=[aim(91),aim(92)]
  expect(attempts.map(a=>a?.successChance).sort()).toEqual([0,1])
  expect(attempts.some(a=>a?.labelZh.includes('绕行'))).toBe(true)
  expect(aim(65)?.successChance).toBe(1)
})
