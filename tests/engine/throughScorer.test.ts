import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {passReceiver} from '../../src/domain'
import {applyLiveKeyMomentOutcome} from '../../src/engine/liveMatch'

it.each([29,72])('79 分钟反击直塞到 x=%i，进球人必须是点到的前插队员',x=>{
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const partner=r.lineups![side].find(p=>!p.isUser && p.position==='CB')!
  w.office!.pitch={mode:'manual',partner:partner.id,memories:[],club:w.clubId}
  const m=r.keyMoments![0]
  m.kind='counterAttack'
  m.minute=79
  m.sequence=[]
  m.options=[{...m.options[0],id:'through',assistOnSuccess:true,goalOnSuccess:false}]
  m.outcome={optionId:'through@'+x+',42',success:true,goal:false,assist:true,textZh:'',coachDelta:0,ratingDelta:.5,moraleDelta:0}
  applyLiveKeyMomentOutcome(w,r,m.minute,m.outcome)
  const receiver=passReceiver(r,side,partner.id,x>=50)!
  expect(r.goals.at(-1)).toMatchObject({scorerId:receiver.id,assistId:w.playerId})
})
