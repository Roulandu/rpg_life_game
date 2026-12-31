import {it,expect} from 'vitest'
import {generateKeyMoments} from '../../src/engine'
import {balancePlayer} from '../fixtures/movesBalanceReplay'
import {createRng} from '../../src/lib'

it('挡出两次的门将才能遇到一次晚变向，传中不使用',()=>{
  const player=balancePlayer()
  player.position='GK'
  const make=()=>({player,rng:createRng(3),minutes:90,isHome:true})
  const saves=generateKeyMoments(make()).filter(m=>m.kind==='save')
  for(const m of saves)m.outcome={success:true,goal:false,assist:false,textZh:'',optionId:'save',moraleDelta:0,coachDelta:0,ratingDelta:.3}
  const find=(n:number)=>generateKeyMoments({...make(),previousSaves:saves.slice(0,n)}).filter(m=>m.id.includes(':disguise:'))
  expect(find(1)).toHaveLength(0)
  expect(find(2)).toHaveLength(1)
  expect(find(2)[0].id).not.toContain(':cross:')
})
