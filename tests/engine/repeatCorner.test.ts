import {expect,it} from 'vitest'
import {generateKeyMoments} from '../../src/engine/keyMomentGen'
import {createRng} from '../../src/lib'
import {recentCorner} from '../../src/engine/returnPattern'
import {academyTrial} from '../../src/domain'
import {playToKeyMoments,readyWorld} from '../fixtures/matchday'
import {aerialEnd} from '../../src/domain'

const w=readyWorld()
const player={...w.players[w.playerId],position:'CB' as const}
function next(seed:number,prior?:number,international=false){
  const moments=generateKeyMoments({player,rng:createRng(seed,'air'),minutes:30,startMinute:60,isHome:false,
    previousAttack:prior,defendPlan:true,international})
  return moments.find(m=>m.kind==='headerDuel')!
}
it('上一场 77 分钟角球攻门，本场改做门前防空，时间错开',()=>{
  for(let i=1;i<=60;i++){
    const m=next(i,77)
    expect(m.minute).not.toBe(77)
    expect(aerialEnd(m)).toBe('defend')
    expect(m.promptZh).toContain('77′')
    expect(m.options.length).toBeGreaterThan(1)
  }
})
it('不把俱乐部空战记忆带进国际比赛，无历史仍有角球机会',()=>{
  expect(next(8,77,true)).toEqual(next(8,undefined,true))
  expect(Array.from({length:25},(_,i)=>next(i)).some(m=>aerialEnd(m)==='attack')).toBe(true)
})


it('仅取同俱乐部本人出场并完成的角球攻门时间',()=>{
  const {world,report}=playToKeyMoments()
  const m={...academyTrial(1,'shield',true),id:'km:air:attack:77',minute:77,
    outcome:{optionId:'head',success:false,textZh:'顶偏',ratingDelta:0,moraleDelta:0,coachDelta:0,goal:false,assist:false}}
  const r={...report,status:'final' as const,keyMoments:[m]}
  expect(recentCorner(world,r)).toBe(77)
  expect(recentCorner(world)).toBeUndefined()
  expect(recentCorner(world,{...r,keyMoments:[{...m,outcome:undefined}]})).toBeUndefined()
  expect(recentCorner(world,{...r,userPlayed:false})).toBeUndefined()
  expect(recentCorner(world,{...r,fixtureId:'national:77'})).toBeUndefined()
  expect(recentCorner(world,{...r,homeId:'other',awayId:'other2'})).toBeUndefined()
})
