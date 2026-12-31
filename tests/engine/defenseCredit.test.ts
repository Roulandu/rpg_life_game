import {it,expect} from 'vitest'
import {type KeyMoment,academyTrial} from '../../src/domain'
import {roleCredit} from '../../src/engine/growthReport'
import {momentRatingDelta, concededWhilePlaying} from '../../src/engine/matchFinalize'
import {playToKeyMoments} from '../fixtures/matchday'

function attempt(kind:'save'|'duel',win:boolean) {
  const m:KeyMoment={...academyTrial(2,'shield',true),id:'km:defense:retry:lanes:craft:tempo:finish:wing:readback:71',kind,minute:71,
    sequence:['seq:1:block',win?'seq:2:reset':'seq:2:recover'],roll:win?0:.999}
  m.duel!.field!.role=kind==='save'?'GK':'DEF'
  m.outcome={optionId:m.sequence![1],success:!win,goal:false,assist:false,textZh:'后续处理',coachDelta:0,moraleDelta:0,ratingDelta:win?-.2:.2}
  return m
}
it.each([['save','GK'],['duel','CB']] as const)('%s 抢回球和出球各算一次，回防成功不是扑救或抢断', (kind,position)=>{
  const {world,report}=playToKeyMoments()
  const p=world.players[world.playerId]
  p.position=position
  report.keyMoments=[attempt(kind,true)]
  expect(roleCredit(p,report).bonus).toBe(.2)
  expect(momentRatingDelta(report)).toBeCloseTo(0)
  report.keyMoments=[attempt(kind,false)]
  expect(roleCredit(p,report).bonus).toBe(0)
  expect(momentRatingDelta(report)).toBeCloseTo(0)
})
it('替补门将不承担上场前和离场后的失球',()=>{
  const {report}=playToKeyMoments()
  report.userStarted=false
  report.userPlayed=true
  report.userMinutes=22
  report.events=[{type:'sub',minute:60,isUser:true,text:'登场'}]
  report.goals=[33,61,88].map(minute=>({minute,side:'away',scorerId:'p',scorerName:'对手'}))
  report.awayGoals=3
  expect(concededWhilePlaying(report,report.homeId)).toBe(1)
})
