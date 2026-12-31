import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {academyTrial,manualChoice,passLane,type KeyMoment} from '../../src/domain'
import {preparePlan} from '../../src/engine/pitchStory'

function fixture(){
  const {world:w,report:r}=playToKeyMoments()
  const side:'home'|'away'=r.homeId===w.clubId?'home':'away'
  const [a,b]=r.lineups![side].filter(p=>!p.isUser && p.position!=='GK')
  r.lineups![side]=[a,b]
  w.players[w.playerId].position='CB'
  w.office!.pitch={mode:'manual',partner:a.id,route:'link',memories:[],club:w.clubId}
  const m:KeyMoment={...academyTrial(1,'shield',false),sequence:[],id:'km:defense:retry:track:lanes:craft:finish:wing:cinema:72',kind:'duel'}
  m.duel!.field!.role='DEF'
  delete m.outcome
  r.keyMoments=[m]
  const optionId='seq:2:split@76,42,58,56,50'
  const last:KeyMoment={...m,plan:'link',minute:75,directed:true,outcome:{optionId,success:true,assist:true,goal:false,ratingDelta:1,moraleDelta:1,coachDelta:1,textZh:''}}
  w.lastMatch={...r,status:'final',userPlayed:true,fixtureId:'former',keyMoments:[last],
    goals:[{side,minute:75,scorerId:b.id,scorerName:b.name,assistId:w.playerId,isUserAssist:true}]}
  return {w,r,m,last,side,a,b} as const
}

it('协防后记住助攻对象，连续盯防，反向直塞或同侧绕传解围，重入不叠加',()=>{
  const {w,r,m}=fixture()
  preparePlan(w,r)
  preparePlan(w,r)
  expect(m.id.match(/:markR:/g)).toHaveLength(1)
  const id='seq:2:split'
  for(const t of [11,57,99])expect(passLane(m,id,t).side).toBe(1)
  const play=(x:number,curve:number)=>manualChoice(m,{...m.options[0],id},id+'@'+[x,42,58,57,curve].join(','),false)
  expect(play(76,50)?.successChance).toBe(0)
  expect(play(24,50)?.successChance).toBe(1)
  expect(play(76,74)?.successChance).toBe(1)
})

it('上次进球人换成左路搭档后追人不追边',()=>{
  const {w,r,m,b}=fixture()
  w.office!.pitch!.partner=b.id
  preparePlan(w,r)
  expect(m.id).toContain(':markL:')
})

it.each(['auto','out','miss','live','other'])('%s 不添加虚构盯人',type=>{
  const {w,r,m,last,side,a}=fixture()
  if(type==='auto')last.directed=false
  if(type==='out')r.lineups![side]=[a]
  if(type==='miss')last.outcome!.assist=false
  if(type==='live')w.lastMatch!.status='live'
  if(type==='other')w.lastMatch!.goals[0].assistId='other'
  preparePlan(w,r)
  expect(m.id).not.toContain(':mark')
})


import {linkReply} from '../../src/engine/linkReply'

it.each([true,false])('上轮右路被盯，赛后按实际分球方向讲述结果 %s',around=>{
  const {w,r,m,last,b}=fixture()
  preparePlan(w,r)
  r.userPlayed=true
  w.players[w.playerId].injury=null
  m.directed=true
  m.outcome={...last.outcome!,optionId:around?'seq:2:split@76,42,58,57,74':'seq:2:split@24,42,58,57,50'}
  const reply=linkReply(w,r,m)
  expect(reply).toContain(around?'绕过贴身盯防':'改找左路')
  if(around)expect(reply).toContain(b.nameZh??b.name)
  m.outcome!.assist=false
  expect(linkReply(w,r,m)).toContain('射门被扑')
})
