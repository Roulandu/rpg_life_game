import {it,expect} from 'vitest'
import {academyTrial,sequenceView,type KeyMoment} from '../../src/domain'

import {aimedOption} from '../../src/domain/pitchStory'
import {keeperPose} from '../../src/domain/shotRead'
import {passLane} from '../../src/domain/lanes'

const m:KeyMoment={...academyTrial(0,'vision',false),kind:'oneOnOne',id:'km:read:carry:lanes:craft:rushline:2'}
it.each(['chip','chipKeeper'])('%s 必须越过出击门将再下坠，不能照搬推射',id=>{
  const k={...m,options:[{...m.options[0],id,goalOnSuccess:true}]}
  const run=(power:number,beat:number)=>aimedOption(k,id+'@50,12,'+power+','+beat+',50')
  expect(run(56,5)?.successChance).toBe(0)
  expect(run(56,65)?.successChance).toBe(1)
  expect(run(77,65)?.successChance).toBe(0)
  expect(run(56,98)?.successChance).toBe(0)
  expect(keeperPose(k,65)).toHaveProperty('advance')
})

it('双人补位封住早传和晚传，队友跑开时才有线路',()=>{
  const k={...m,plan:'link' as const,pressureRead:true}
  function pass(t:number) {
    const x=passLane(k,'seq:1:link',t).side<0?76:24
    return sequenceView({...k,sequence:['seq:1:link@'+x+',42,58,'+t+',50']})?.last
  }
  expect(pass(2)?.success).toBe(false)
  expect(pass(52)?.success).toBe(true)
  expect(pass(99)?.success).toBe(false)
})