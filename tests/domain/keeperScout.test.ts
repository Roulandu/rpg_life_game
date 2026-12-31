import {it,expect} from 'vitest'
import {academyTrial,keeperPose,manualChoice} from '../../src/domain'
it('对手按此前射门提前预判，假射能够改变实际落位',()=>{
  const m={...academyTrial(1,'ice',false),id:'km:read:carry:wing:studyL:53'}
  const o={...m.options[0],id:'seq:2:shoot'}
  const take=(fake:number)=>manualChoice(m,o,o.id+'@39,16,76,76,'+fake,false)
  expect(keeperPose(m,30).hint).toMatch(/左/)
  expect(take(50)?.successChance).toBe(0)
  expect(take(80)?.successChance).toBe(1)
  expect(take(80)?.labelZh).toContain('假射')
})
