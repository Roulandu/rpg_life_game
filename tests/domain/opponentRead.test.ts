import {expect,it} from 'vitest'
import {academyTrial,passLane,controlWindow,type KeyMoment} from '../../src/domain'
import {playToKeyMoments} from '../fixtures/matchday'
import {filmRead,showSide} from '../../src/domain/opponentRead'

it('只读取自己亲手作出的第一次防守，不把后续短传当作扑救方向',()=>{
  const {report}=playToKeyMoments()
  report.userPlayed=true
  report.status='final'
  const m=report.keyMoments![0]
  Object.assign(m,{kind:'save',directed:true,minute:71,sequence:['seq:1:block@30,57,65,55,51','seq:2:reset@76,42,58,67,50'],
    outcome:{optionId:'seq:2:reset@76,42,58,67,50'}})
  report.keyMoments=[m]
  expect(filmRead(report)).toEqual({kind:'bait',side:'L',minute:71})
  m.directed=false
  expect(filmRead(report)).toBeUndefined()
})
it('对手先向左晃，再抢右路，真正出脚时的判定一致',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'duel',id:'km:defense:retry:track:lanes:craft:baitL:1'}
  expect(showSide(m,.2,1)).toBe(-1)
  expect(showSide(m,1,1)).toBe(1)
  expect(controlWindow(m,'seq:1:block').run).toBe('右')
  expect(controlWindow({...m,id:m.id.replace('baitL','baitR')},'seq:1:block').run).toBe('左')
})
it('上次走右翼，先封右翼，随后空当转移',()=>{
  const m={...academyTrial(1,'vision',false),id:'km:read:carry:lanes:craft:readback:screenR:1'}
  for(const id of ['seq:1:combine','seq:1:split','seq:1:link']){
    expect(passLane(m,id,0).side).toBe(1)
    expect(passLane(m,id,passLane(m,id,0).switchAt+3).side).toBe(-1)
  }
})


import {channelStep,gradeLine} from '../../src/domain'
it('外压后接应人换位，五步输入能独立还原，不看未来路线',()=>{
  const m={...academyTrial(1,'shield',true),id:'km:defense:track:craft:cinema:1'}
  const line:number[]=[]
  expect(channelStep(m,[25]).wing).not.toEqual(channelStep(m,[75]).wing)
  for(let i=0;i<5;i++)line.push(channelStep(m,line).wide?75:25)
  expect(gradeLine(m,line)).toMatchObject({success:true,count:5})
  expect(gradeLine(m,line.map(n=>100-n)).success).toBe(false)
  const wrong:number[]=[]
  for(let i=0;i<5;i++)wrong.push(channelStep(m,wrong).wide?25:75)
  expect(gradeLine(m,wrong).count).toBe(0)
})



it('录像只取最近一次有效角度射门的分钟，不把后续中路射门写成偏好',()=>{
  const {report:r}=playToKeyMoments()
  const base=r.keyMoments![0]
  r.userPlayed=true
  r.status='final'
  function shot(minute:number,x:number):KeyMoment {
    const optionId='seq:2:shoot@'+x+',16,77,70,50'
    return {...base,minute,kind:'oneOnOne',directed:true,sequence:['seq:1:dribble',optionId],
      outcome:{optionId,success:false,textZh:'扑出',goal:false,assist:false,ratingDelta:-.2,moraleDelta:0,coachDelta:0}}
  }
  r.keyMoments=[shot(60,39),shot(68,61),shot(85,50)]
  expect(filmRead(r)).toEqual({kind:'study',side:'R',minute:68})
  r.keyMoments=[shot(85,50)]
  expect(filmRead(r)).toBeUndefined()
})

import {passReceiver} from '../../src/domain'
it('对手录像里右路接应在替补前锋缺席时找另一位中场，缺少接应时不让一人分饰两翼',()=>{
  const {report:r}=playToKeyMoments()
  const player=r.lineups!.home[0]
  const pair={...player,id:'pair',position:'ST' as const,isUser:false}
  const mid={...player,id:'mid',position:'CM' as const,isUser:false}
  r.lineups!.home=[pair,mid]
  expect(passReceiver(r,'home',pair.id,true)?.id).toBe(mid.id)
  r.lineups!.home=[pair]
  expect(passReceiver(r,'home',pair.id,true)).toBeUndefined()
  r.lineups!.home=[mid]
  expect(passReceiver(r,'home')?.id).toBe(mid.id)
})

