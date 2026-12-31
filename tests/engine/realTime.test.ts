import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {momentRatingDelta} from '../../src/engine/matchFinalize'

it('只奖励本人实时扑救成功，辅助或失手不加分',()=>{
  const {report:r}=playToKeyMoments()
  const m=r.keyMoments![0]
  r.keyMoments=[m]
  Object.assign(m,{directed:true,kind:'save',id:'km:defense:close:retry:lanes:craft:4',
    outcome:{success:true,optionId:'block@30,57,65,50,51',ratingDelta:.2}})
  delete m.sequence
  expect(momentRatingDelta(r)).toBeCloseTo(.3)
  m.directed=false
  expect(momentRatingDelta(r)).toBeCloseTo(.2)
  m.directed=true
  m.outcome!.success=false
  expect(momentRatingDelta(r)).toBeCloseTo(.2)
  m.outcome!.success=true
  m.outcome!.optionId='block@30,57,65,50,50'
  expect(momentRatingDelta(r)).toBeCloseTo(.2)
})
