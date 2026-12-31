import {expect,it} from 'vitest'
import { createRng } from '../../src/lib'
import { generateKeyMoments } from '../../src/engine'
import { balancePlayer } from '../fixtures/movesBalanceReplay'

it('前一场首个险情相同时，变化首球时间和场景，保持分钟顺序与替补时段',()=>{
  const player=balancePlayer()
  player.position='GK'
  const request={player, minutes:30, startMinute:60, isHome:true}
  const generate=()=>({...request,rng:createRng(32)})
  const first=generateKeyMoments(generate()).find(m=>m.kind==='save')!
  const next=generateKeyMoments({...generate(),previousSave:first})
  const attempt=next.find(m=>m.kind==='save')!
  expect(attempt.minute).not.toEqual(first.minute)
  expect(attempt.titleZh).not.toEqual(first.titleZh)
  expect(next.every((m,i)=>m.minute>(next[i-1]?.minute??61)&&m.minute<90)).toBe(true)
})

it('回归: 前锋相邻两场不能照搬点球、运动战与角球的完整次序',()=>{
  const player=balancePlayer()
  player.position='ST'
  const request=()=>({player,minutes:30,startMinute:60,rng:createRng(22),isHome:true})
  const prev=generateKeyMoments(request()).map(m=>m.kind)
  const second=generateKeyMoments({...request(),previousKinds:prev})
  expect(second.map(m=>m.kind)).not.toEqual(prev)
  expect(second.map(m=>m.minute)).toEqual(second.map(m=>m.minute).sort((a,b)=>a-b))
})
