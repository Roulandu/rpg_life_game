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

it('相邻两场每一次扑救都避开同分钟同类型，含第二、第三次扑救',()=>{
  const player=balancePlayer()
  player.position='GK'
  const build=(seed:number)=>({player,minutes:30,startMinute:60,isHome:true,rng:createRng(seed)})
  for(let seed=1;seed<=40;seed++){
    const prev=generateKeyMoments(build(seed)).filter(m=>m.kind==='save')
    const next=generateKeyMoments({...build(seed+1),previousSave:prev[0],previousSaves:prev})
    for(const [i,m] of next.entries()){
      expect(m.minute).toBeGreaterThan(next[i-1]?.minute??61)
      expect(m.minute).toBeLessThan(90)
      if(m.kind==='save')expect(prev.some(k=>k.minute===m.minute&&k.titleZh===m.titleZh)).toBe(false)
    }
  }
})
it('中卫同场不连续安排两次相同解围',()=>{
  const player=balancePlayer()
  player.position='CB'
  for(let seed=1;seed<=80;seed++){
    const list=generateKeyMoments({player,minutes:90,isHome:true,rng:createRng(seed),defendPlan:true})
    expect(list.some((m,i)=>m.kind==='clearance'&&list[i+1]?.kind===m.kind)).toBe(false)
  }
})

it('前一场首球类型不同，第二、第三球仍不能同时复刻',()=>{
  const player=balancePlayer()
  player.position='GK'
  const build=()=>({player,minutes:30,startMinute:60,isHome:true,rng:createRng(78)})
  const prev=generateKeyMoments(build()).filter(k=>k.kind==='save')
  const first={...prev[0],titleZh:'不同的第一球',minute:63}
  const next=generateKeyMoments({...build(),previousSave:first,previousSaves:[first,...prev.slice(1)]})
  expect(next.some(m=>prev.slice(1).some(k=>m.minute===k.minute&&m.titleZh===k.titleZh))).toBe(false)
})
