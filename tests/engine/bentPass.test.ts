import {it,expect} from 'vitest'
import {passLane,sequenceView} from '../../src/domain'
import {resolveKeyMoment} from '../../src/engine/keyMoments'
import {playToKeyMoments} from '../fixtures/matchday'
import {importWorld,exportWorld} from '../../src/db'
it('绕传越过同侧盯防，进球助攻与读档可复现',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const m=r.keyMoments![0]
  m.id+=':cinema:finish:wing:'
  m.roll=.001
  m.plan='link'
  const id='seq:1:split'
  const side=passLane(m,id,49).side
  const input=id+'@'+[50+26*side,42,58,49,50+27*side]
  const before=r.userAssists
  resolveKeyMoment(w,m.id,input,{directed:true,advance:false})
  expect(sequenceView(m)?.last?.success).toBe(true)
  expect(r.userAssists).toBe(before+1)
  expect(importWorld(exportWorld(w)).lastMatch?.keyMoments?.[0].outcome?.optionId).toBe(input)
})
