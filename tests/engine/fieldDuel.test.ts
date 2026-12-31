import {it,expect} from 'vitest'
import {generateKeyMoments} from '../../src/engine/keyMomentGen'
import {readyWorld} from '../fixtures/matchday'
import {createRng} from '../../src/lib'
import {timedDefense} from '../../src/domain'

it('即使没有对手录像，中场抢断也应看重心和时机',()=>{
  const w=readyWorld()
  const player={...w.players[w.playerId],position:'CM' as const}
  const ms=Array.from({length:6},(_,i)=>generateKeyMoments({player,rng:createRng(i),minutes:90,isHome:true})).flat()
  const actions=ms.filter(m=>m.kind==='duel')
  expect(actions.length).toBeGreaterThan(0)
  for(const m of actions){
    expect(timedDefense(m,'seq:1:block')).toBe(true)
    expect(m.id).not.toContain(':bait')
  }
})
