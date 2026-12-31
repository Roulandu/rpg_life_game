import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {momentRatingDelta} from '../../src/engine/matchFinalize'
import {computeUserRating} from '../../src/engine/matchUser'
import {roleCredit} from '../../src/engine/growthReport'
import {createRng} from '../../src/lib'

it('零封中四次成功和八次全胜有差距，四次失误不能靠堆叠分数封顶',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const user=w.players[w.playerId]
  user.position='GK'
  function grade(won:number){
    r.keyMoments=Array.from({length:8},(_,i)=>{
      const m:KeyMoment={...academyTrial(2,'shield',false),kind:'save',minute:21+i,id:'km:defense:close:line:glove:'+i,
        sequence:undefined,outcome:{success:i<won,optionId:'reflex',goal:false,assist:false,ratingDelta:i<won?.8:-.2,
          textZh:'',coachDelta:0,moraleDelta:0}}
      m.duel!.field!.role='GK'
      return m
    })
    const rng=createRng(47,'keepers')
    return computeUserRating({user,goals:0,assists:0,goalsFor:1,goalsAgainst:0,minutes:90,played:true,rng,
      keyMomentDelta:momentRatingDelta(r)+roleCredit(user,r).bonus})!
  }
  expect(grade(4)).toBeLessThan(9)
  expect(grade(6)).toBeGreaterThan(grade(4))
  expect(grade(8)).toBeGreaterThan(grade(6))
})
