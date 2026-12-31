import {it,expect} from 'vitest'
import {createdChance} from '../../src/domain/passFinish'
import {academyTrial,type KeyMoment} from '../../src/domain'

it.each(['launch','master','square','split','layoff'])('最后一传 %s 不把同一次助攻统计为两种创造机会',name=>{
  const m:KeyMoment={...academyTrial(1,'vision',true),kind:'counterAttack',id:'km:read:lanes:finish:wing:cinema:88',
    outcome:{optionId:'seq:2:'+name+'@24,42,58,51,50',success:true,assist:true,goal:false,textZh:'',moraleDelta:0,coachDelta:0,ratingDelta:0}}
  expect(createdChance(m)).toBe('助攻')
  m.outcome!.assist=false
  expect(createdChance(m)).toBe('队友射门被扑')
  m.outcome!.optionId='seq:2:'+name
  expect(createdChance(m)).toBeUndefined()
})
