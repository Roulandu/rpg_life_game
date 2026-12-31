import {expect,it} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {lastCorner} from '../../src/domain/keeperScout'
import {generateKeyMoments} from '../../src/engine'
import {createRng} from '../../src/lib'
it('上场手操射门被研究，自动、传球和中路不伪造侧向偏好',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const k=r.keyMoments![0]
  Object.assign(r,{status:'final',userPlayed:true,keyMoments:[k]})
  k.sequence=['seq:1:dribble@27,53,65,56,72','seq:2:shoot@39,16,76,70,50']
  Object.assign(k,{directed:true,outcome:{optionId:k.sequence[1],goal:true}})
  const study=lastCorner(r)
  expect(study).toBe('L')
  const next=generateKeyMoments({player:w.players[w.playerId],rng:createRng(61),minutes:90,isHome:true,study})
  expect(next.some(m=>m.id.includes(':studyL:'))).toBe(true)
  k.directed=false
  expect(lastCorner(r)).toBeUndefined()
  k.directed=true
  for(const input of ['seq:1:split@24,42,58,22,50','seq:1:shoot@50,16,76,71,50']){
    k.sequence=[input]
    Object.assign(k,{outcome:{optionId:input,success:true}})
    expect(lastCorner(r)).toBeUndefined()
  }
})