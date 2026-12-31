import {it,expect} from 'vitest'
import {momentDelta,momentumOf} from '../../src/ui/screens/matchday/matchdayUtils'
import {academyTrial,type KeyMoment} from '../../src/domain'

it('手抛被断的回合影响包含前一步的扑救评分，士气与信任沿用实际结算',()=>{
  const m:KeyMoment={...academyTrial(2,'shield',true),id:'km:defense:close:retry:lanes:craft:tempo:wing:readback:cinema:2',
    kind:'save',roll:0,sequence:['seq:1:block','seq:2:throw@50,42,58,66,50'],
    outcome:{success:false,goal:false,assist:false,optionId:'seq:2:throw',textZh:'被断',ratingDelta:-.2,moraleDelta:-1,coachDelta:-1}}
  m.duel!.field!.role='GK'
  expect(momentDelta(m)).toEqual({rating:0,morale:-1,coach:-1})
  expect(momentumOf([m]).rating).toBe(0)
  expect(momentDelta({...m,sequence:undefined}).rating).toBe(-.2)
})
