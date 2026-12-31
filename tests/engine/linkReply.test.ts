import {it,expect} from 'vitest'
import {recordPitchStory} from '../../src/engine/pitchStory'
import {playToKeyMoments} from '../fixtures/matchday'
import {academyTrial,type KeyMoment} from '../../src/domain'

function play(x:number,success:boolean,assist:boolean){
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const [a,b]=r.lineups![side].filter(p=>!p.isUser && p.position!=='GK')
  r.lineups![side]=[{...a,number:7,nameZh:'沃德'},{...b,number:9,nameZh:'琼斯'}]
  const input='seq:1:split@'+x+',42,58,4,50'
  const m:KeyMoment={...academyTrial(0,'ice',true),kind:'bigChance',id:'km:read:lanes:finish:wing:cinema:screenL:55',
    minute:72,plan:'link',sequence:[input],directed:true,
    outcome:{optionId:input,success,assist,goal:false,textZh:'处理',coachDelta:0,moraleDelta:0,ratingDelta:0}}
  Object.assign(r,{status:'final',keyMoments:[m],userPlayed:true,userAssists:assist?1:0,goals:[],userGoals:0})
  w.office!.pitch={mode:'manual',club:w.clubId,partner:a.id,memories:[],route:'link'}
  function settle(){
    recordPitchStory(w,r)
    return w.office!.pitch!.memories[0]
  }
  return {m,w,r,settle}
}

it('搭档牵制并换右路时记住真正的接应人',()=>{
  const {settle}=play(76,true,true)
  const memory=settle()
  expect(memory.kept).toBe(true)
  expect(memory.response).toMatch(/沃德.*牵制.*琼斯.*破门/)
})
it('左路传到后队友射失，和中途被断分开表达',()=>{
  expect(play(24,true,false).settle().response).toMatch(/沃德.*被扑/)
  const msg=play(76,false,false).settle().response
  expect(msg).toMatch(/传向.*琼斯.*被断/)
  expect(msg).not.toContain('琼斯接到')
})
it('未亲自操作、缺搭档或无接球人时不编造换线',()=>{
  const a=play(76,true,true)
  a.m.directed=false
  expect(a.settle().response).not.toContain('牵制')
  const b=play(76,true,true)
  delete b.w.office!.pitch!.partner
  expect(b.settle().response).not.toContain('牵制')
})
