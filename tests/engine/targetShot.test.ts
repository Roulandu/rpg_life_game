import {expect,it} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {resolveKeyMoment} from '../../src/engine/keyMoments'
import {controlWindow,academyTrial,sequenceView,type KeyMoment} from '../../src/domain'

function setup(){
  const {world,report}=playToKeyMoments()
  const side=report.homeId===world.clubId?'away':'home'
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'save',minute:45,
    id:'km:defense:close:retry:lanes:craft:tempo:cinema:livefoot:onframe:45'}
  world.players[world.playerId].position='GK'
  m.duel!.field!.role='GK'
  Object.assign(report,{currentMinute:45,keyMoments:[m],userPlayed:true,userStarted:true,userMinutes:90})
  return {world,side,shots:{...report.stats![side]},goals:report.goals.length} as const
}
function choose(w:ReturnType<typeof setup>['world'],key:string,correct:boolean){
  const m=w.lastMatch!.keyMoments![0]
  const {timing,run}=controlWindow(m,key)
  const id=key+'@'+((run==='左')===correct?30:70)+',57,65,'+timing+',51'
  return resolveKeyMoment(w,m.id,id,{advance:false,directed:true})
}
it.each([false,true])('首扑失位后第二次扑救 %s 直接决定同一脚射正的比分，断点恢复只记一次',saved=>{
  const {world,side,goals,shots}=setup()
  expect(choose(world,'seq:1:block',false)).toBeTruthy()
  expect(world.lastMatch!.keyMoments![0].outcome).toBeUndefined()
  const w=structuredClone(world)
  const r=w.lastMatch!
  expect(choose(w,'seq:2:recover',saved)).toBeTruthy()
  expect(r.goals).toHaveLength(goals+Number(!saved))
  expect(r.stats![side].shots).toBe(shots.shots+1)
  expect(r.stats![side].shotsOnTarget).toBe(shots.shotsOnTarget+1)
  expect(r.keyMoments![0].outcome?.textZh).toContain(saved?'补救挡出':'没能挡住射正')
  expect(r.halfTimeAwayGoals).toBe(r.awayGoals)
  expect(r.halfTimeHomeGoals).toBe(r.homeGoals)
  expect(w.fixtures[r.fixtureId].awayGoals).toBe(r.awayGoals)
  expect(choose(w,'seq:2:recover',saved)).toBeNull()
})
it('第一下已经扑住，出球结果不倒算为失球',()=>{
  const {world:w,goals,side,shots}=setup()
  const r=w.lastMatch!
  expect(choose(w,'seq:1:block',true)).toBeTruthy()
  const m=r.keyMoments![0]
  const next=sequenceView(m)!.options[0]
  expect(resolveKeyMoment(w,m.id,next.id+'@0,99,0,1,50',{advance:false})).toBeTruthy()
  expect(m.outcome?.textZh).toContain('首扑挡出')
  expect(r.goals).toHaveLength(goals)
  expect(r.stats![side].shotsOnTarget).toBe(shots.shotsOnTarget+1)
})


it('自动比赛也只结算一次射正',()=>{
  const {world:w,shots,side}=setup()
  const m=w.lastMatch!.keyMoments![0]
  const action=m.options[0].id
  expect(resolveKeyMoment(w,m.id,action,{advance:false})).toBeTruthy()
  expect(m.directed).toBeFalsy()
  expect(w.lastMatch!.stats![side].shots).toBe(shots.shots+1)
  expect(w.lastMatch!.stats![side].shotsOnTarget).toBe(shots.shotsOnTarget+1)
})
it('伤退后不会再让这球改写比分',()=>{
  const {world:w,shots,goals,side}=setup()
  const r=w.lastMatch!
  r.events.push({type:'injury',isUser:true,minute:42} as typeof r.events[number])
  choose(w,'seq:1:block',false)
  choose(w,'seq:2:recover',false)
  expect(r.goals).toHaveLength(goals)
  expect(r.stats![side].shots).toBe(shots.shots)
})
