import {it,expect} from 'vitest'
import {generateWorld} from '../../src/world'
import {recordPitchStory} from '../../src/engine/pitchStory'
import {startUserMatch} from '../../src/engine/liveMatch'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {starterOptions,TEST_NOW} from '../fixtures/career'

it.each([[3,true],[2,false]] as const)('替补门将真实防守成功 %s 次，6.9 分的下轮资格按实际贡献判定',(count,rotation)=>{
  const w=generateWorld(starterOptions({position:'GK'}),TEST_NOW)
  w.office!.pitch={mode:'manual',club:w.clubId,memories:[],trial:{line:'',success:true,scored:false,path:[]}}
  const f=Object.values(w.fixtures).find(x=>[x.awayId,x.homeId].includes(w.clubId))!
  const r=startUserMatch(w,f)
  const keyMoments=Array.from({length:4},(_,i):KeyMoment=>({
    ...academyTrial(1,'shield',true),kind:'save',id:'km:defense:close:'+(62+i),minute:62+i,
    outcome:{optionId:'block',success:i<count,goal:false,assist:false,ratingDelta:0,coachDelta:0,moraleDelta:0,textZh:''}
  }))
  Object.assign(r,{userRating:6.9,status:'final',userPlayed:true,userStarted:false,userGoals:0,userAssists:0,keyMoments})
  recordPitchStory(w,r)
  const story=w.office!.pitch.memories[0]
  expect(story.rotation).toBe(rotation)
  if(rotation)expect(story.response).toContain('3 次救险')
})
