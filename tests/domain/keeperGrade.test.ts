import {it,expect} from 'vitest'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {keeperGrade} from '../../src/domain/keeperGrade'

function save(n:number,ok:boolean):KeyMoment{
  const m:KeyMoment={...academyTrial(2,'shield',true),kind:'save',minute:n,id:'km:defense:rush:retry:lanes:craft:'+n,
    sequence:undefined,outcome:{success:ok,optionId:'reflex',goal:false,assist:false,ratingDelta:ok?.8:-.2,
      textZh:'',coachDelta:0,moraleDelta:0}}
  m.duel!.field!.role='GK'
  return m
}

it('多次扑救中，出球丢失扣分，补救比被直接突破好，进攻和未结算不参与',()=>{
  const win=save(13,true),loss=save(23,false),pass=save(43,false),second=save(51,true)
  pass.roll=0
  pass.sequence=['seq:1:block','seq:2:throw@50,42,58,54,50']
  second.roll=1
  second.sequence=['seq:1:block','seq:2:recover@30,57,65,55,50']
  const idle=save(78,true)
  delete idle.outcome
  const shot=save(85,true)
  shot.kind='oneOnOne'
  expect(keeperGrade([win,loss,idle,shot]).size).toBe(0)
  const notes=keeperGrade([win,loss,pass,second,idle,shot])
  expect(notes.size).toBe(4)
  expect(notes.get(win)).toBeGreaterThan(notes.get(pass)!)
  expect(notes.get(second)).toBeGreaterThan(notes.get(loss)!)
})
