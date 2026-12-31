import {it,expect} from 'vitest'
import {commitment} from '../../src/domain/keeperScout'
import {academyTrial,keeperPose,manualChoice} from '../../src/domain'

it('研究上场左角后门将先压左侧，晚出脚会被二次蹬地封住右角',()=>{
  const m={...academyTrial(1,'ice',false),id:'km:read:carry:wing:studyL:turn:53'}
  const o={...m.options[0],id:'seq:2:shoot'}
  const take=(beat:number,fake=50)=>manualChoice(m,o,o.id+'@61,16,76,'+beat+','+fake,false)
  expect(commitment(m,60,50)?.direction).toBe(1)
  expect(keeperPose(m,41).hint).toContain('左')
  expect(take(41)?.successChance).toBe(1)
  expect(keeperPose(m,87).hint).toContain('右')
  expect(take(87)?.successChance).toBe(0)
  expect(take(87,20)?.successChance).toBe(1)
})
