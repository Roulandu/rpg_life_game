import {it,expect} from 'vitest'
import {recordPitchStory,preparePlan} from '../../src/engine/pitchStory'
import {playToKeyMoments} from '../fixtures/matchday'

it('回归: 84 分钟制胜优先，搭档不会代教练承诺轮换，仍记得约定失误',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const id=r.lineups![side].find(p=>!p.isUser)!.id
  w.office!.pitch={mode:'manual',club:w.clubId,partner:id,memories:[],route:'link'}
  const k=r.keyMoments![0]
  Object.assign(k,{minute:72,plan:'link',sequence:['seq:1:link'],directed:true,outcome:{optionId:'seq:1:link',success:false,textZh:'传球被断'}})
  Object.assign(r,{status:'final',userPlayed:true,userGoals:1,userAssists:1,userStarted:false,userRating:7.8,
    homeGoals:side==='home'?1:0,awayGoals:side==='away'?1:0,goals:[{minute:84,side,isUser:true}]})
  recordPitchStory(w,r)
  const m=w.office!.pitch!.memories[0]
  expect(m.response).toMatch(/^84′.*制胜.*72′.*约定/)
  expect(m.response).toContain(w.clubs[w.clubId].coach.nameZh+'：')
  expect(m.response).not.toContain(w.players[id].nameZh+'：“72′ 你按约定做了。没打成也算数。下次体能')
  expect(m).toMatchObject({minute:72,kept:true,success:false,rotation:true})
})

it('回归: 中卫有防守对抗时优先执行夹击，不在解围出球时包夹',()=>{
  const {world:w,report:r}=playToKeyMoments()
  w.players[w.playerId].position='CB'
  const side=r.homeId===w.clubId?'home':'away'
  const partner=r.lineups![side].find(p=>!p.isUser)!.id
  w.office!.pitch={mode:'manual',club:w.clubId,partner,route:'link',memories:[]}
  const base=r.keyMoments![0]
  const exit={...base,sequence:[],kind:'clearance' as const,id:'km:lanes:exit:craft:1'}
  const duel={...base,sequence:[],kind:'duel' as const,id:'km:defense:retry:lanes:craft:2'}
  r.keyMoments=[exit,duel]
  preparePlan(w,r)
  expect(duel.plan).toBe('link')
  expect(exit.plan).toBeUndefined()
})


it('回归: 守约第一脚传丢，后来回防成功不能记为配合打成',()=>{
  const {world:w,report:r}=playToKeyMoments()
  w.players[w.playerId].position='CB'
  w.office!.pitch={mode:'manual',club:w.clubId,route:'link',memories:[]}
  const k=r.keyMoments![0]
  Object.assign(k,{minute:11,kind:'clearance',id:'km:lanes:exit:craft:1',plan:'link',
    sequence:['seq:1:link@50,42,58,40,50','seq:2:press'],directed:true,
    outcome:{optionId:'seq:2:press',success:true,textZh:'回防成功'}})
  Object.assign(r,{status:'final',userPlayed:true,userStarted:true,userGoals:0,userAssists:0,goals:[],keyMoments:[k]})
  recordPitchStory(w,r)
  const memory=w.office!.pitch!.memories[0]
  expect(memory).toMatchObject({kept:true,success:false,reaction:'retry'})
  expect(memory.response).toContain('回防')
})

it('同为虚晃过人，手操带球突破视为履行破局约定',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const m=r.keyMoments![0]
  w.office!.pitch={mode:'manual',club:w.clubId,route:'solo',memories:[]}
  Object.assign(m,{id:'km:read:carry:lanes:craft:tempo:1',kind:'throughBall',minute:67,plan:'solo',
    directed:true,sequence:['seq:1:dribble@78,31,65,50,20'],outcome:{success:true,optionId:'seq:1:dribble',textZh:'突破'}})
  Object.assign(r,{status:'final',userPlayed:true,keyMoments:[m]})
  recordPitchStory(w,r)
  expect(w.office!.pitch.memories[0].kept).toBe(true)
})
