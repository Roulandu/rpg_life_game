import {pairedRunners} from '../fixtures/runners'
import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {generateKeyMoments} from '../../src/engine/keyMomentGen'
import {applyLiveKeyMomentOutcome} from '../../src/engine/liveMatch'
import {preparePlan} from '../../src/engine/pitchStory'
import {linkReply} from '../../src/engine/linkReply'
import {createRng} from '../../src/lib'
import {academyTrial,type KeyMoment} from '../../src/domain'

it('中卫第二次出场首个任务避开上场开局，临时追加回追不能破坏去重',()=>{
  const {world:w}=playToKeyMoments()
  const player={...w.players[w.playerId],position:'CB' as const}
  for(let i=1;i<35;i++){
    const ms=generateKeyMoments({player,rng:createRng(50,i),minutes:30,startMinute:60,isHome:false,defendPlan:true,
      previousKinds:['headerDuel','duel','clearance','duel']})
    expect(ms[0].kind).not.toBe('headerDuel')
    expect(ms.slice(0,2).map(m=>m.kind)).toContain('duel')
  }
})

it.each([12,88])('再次赴约时第 %i 格传右，赛报和队友回应匹配实际跑到右边的人',t=>{
  const {w,r,side,a,b}=pairedRunners()
  r.lineups![side]=[a,b]
  w.players[w.playerId].position='CB'
  w.office!.pitch!.route='link'
  const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:retry:track:lanes:craft:finish:wing:cinema:72',kind:'duel',sequence:[],minute:72}
  delete m.outcome
  r.keyMoments=[m]
  const optionId='seq:2:launch@76,42,58,'+t+',50'
  const outcome={optionId,success:true,goal:false,assist:true,textZh:'',coachDelta:0,ratingDelta:.5,moraleDelta:0}
  w.lastMatch={...r,fixtureId:'earlier',userPlayed:true,status:'final',goals:[],keyMoments:[{...m,directed:true,plan:'link',
    sequence:['seq:1:link@30,57,65,52,50',optionId],outcome:{...outcome,assist:false}}]}
  preparePlan(w,r)
  expect(m.id).toContain(':exchange:')
  Object.assign(m,{directed:true,outcome})
  w.lastMatch=r
  applyLiveKeyMomentOutcome(w,r,m.minute,outcome)
  const expected=t<50?b:a
  expect(r.goals.at(-1)?.scorerId).toBe(expected.id)
  expect(linkReply(w,r,m)).toContain(expected.nameZh??expected.name)
})
