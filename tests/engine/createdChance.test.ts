import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {roleCredit} from '../../src/engine/growthReport'
import {createdChance} from '../../src/domain/passFinish'
import {academyTrial,type KeyMoment} from '../../src/domain'

function delivery(move:string,minute:number,assist=false):KeyMoment {
  const optionId='seq:2:'+move+'@76,42,58,55,50'
  return {...academyTrial(3,'vision',true),kind:'bigChance',id:'km:read:lanes:finish:wing:cinema:'+minute,minute,
    outcome:{optionId,success:true,goal:false,assist,textZh:'',coachDelta:0,ratingDelta:.2,moraleDelta:0}}
}

it('66 和 77 分钟队友两次被扑，两次创造机会，未形成助攻也有位置贡献',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const p=w.players[w.playerId]
  p.position='CM'
  r.keyMoments=[delivery('square',66),delivery('layoff',77),delivery('shoot',80)]
  expect(roleCredit(p,r)).toEqual({role:'创造机会 × 2',bonus:.4})
  r.keyMoments.push({...delivery('split',81,true),kind:'throughBall'},delivery('launch',90,true))
  expect(roleCredit(p,r)).toEqual({role:'创造机会 × 4',bonus:.6})
})

it('过渡、失败、未完成、未启用最后一传的老球权不误记',()=>{
  const stopped=delivery('split',66)
  stopped.outcome!.success=false
  const pending=delivery('square',72)
  delete pending.outcome
  const legacy={...delivery('layoff',77),id:'km:read:legacy'}
  for(const m of [stopped,pending,legacy,delivery('reset',82),delivery('combine',83)])expect(createdChance(m)).toBeUndefined()
})
