import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {adjustCover} from '../../src/engine/coverRead'
import type {KeyMoment} from '../../src/domain'

it.each([true,false])('只根据真正手操的前一次五步卡位改变下一次接应 %s',directed=>{
  const {report:r}=playToKeyMoments()
  const first:KeyMoment={...r.keyMoments![0],kind:'duel',minute:20,directed,id:'km:defense:track:line:cinema:20',
    sequence:undefined,outcome:{optionId:'shoulder@25,75,25,25,75',success:true,goal:false,assist:false,ratingDelta:0,coachDelta:0,moraleDelta:0,textZh:'成功'}}
  const next={...first,id:'km:defense:track:line:cinema:48',minute:48,sequence:[],outcome:undefined}
  r.keyMoments=[first,next]
  adjustCover(r,next)
  expect(next.id.includes(':cutIn:')).toBe(directed)
  const id=next.id
  adjustCover(r,next)
  expect(next.id).toBe(id)
})
