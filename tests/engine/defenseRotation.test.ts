import {expect,it} from 'vitest'
import {generateWorld} from '../../src/world'
import {recordPitchStory} from '../../src/engine/pitchStory'
import {determineUserSelection} from '../../src/engine/matchUser'
import {startUserMatch} from '../../src/engine/liveMatch'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {createRng} from '../../src/lib'
import {starterOptions,TEST_NOW} from '../fixtures/career'

it.each([
  ['GK',8.5,true,true],['CB',9,true,true],['GK',7.9,true,false],['CB',8.3,false,false]
] as const)('%s 替补防守表现 %s，防守成功 %s', (position,userRating,success,expected)=>{
  const w=generateWorld(starterOptions({position}),TEST_NOW)
  const p=w.players[w.playerId]
  w.office!.pitch={mode:'manual',club:w.clubId,memories:[],trial:{path:[],success:true,scored:false,line:'解围'}}
  const f=Object.values(w.fixtures).find(x=>[x.awayId,x.homeId].includes(w.clubId))!
  const r=startUserMatch(w,f)
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:position==='GK'?'save':'duel',id:'km:defense:close:75',minute:75}
  m.duel!.field!.role=position==='GK'?'GK':'DEF'
  m.outcome={optionId:'block',success,goal:false,assist:false,ratingDelta:.2,coachDelta:0,moraleDelta:0,textZh:'门前'}
  Object.assign(r,{userRating,status:'final',userPlayed:true,userStarted:false,userGoals:0,userAssists:0,keyMoments:[m]})
  recordPitchStory(w,r)
  expect(w.office!.pitch.memories[0].rotation).toBe(expected)
  if(!expected)return
  p.fitness=90
  for(const k of Object.keys(p.attributes) as (keyof typeof p.attributes)[])p.attributes[k]=10
  const select=()=>determineUserSelection(w,w.clubs[w.clubId],createRng(11))
  expect(select().started).toBe(false)
  expect(select().minutes).toBeGreaterThan(0)
  p.fitness=44
  expect(select().minutes).toBe(0)
})
