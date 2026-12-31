import {it,expect} from 'vitest'
import {generateKeyMoments} from '../../src/engine/keyMomentGen'
import {createRng} from '../../src/lib'
import {readyWorld} from '../fixtures/matchday'
import {controlWindow,showSide,timedDefense,type FilmRead} from '../../src/domain'

const w=readyWorld()
const player={...w.players[w.playerId],position:'CM' as const}
function opportunities(minutes:number,film?:FilmRead,international=false){
  return generateKeyMoments({player,rng:createRng(8),minutes,startMinute:90-minutes,isHome:true,film,international,
    previousKinds:['duel','throughBall','bigChance'],defendPlan:true})
}
it.each(['L','R'] as const)('中场替补不会漏掉录像预告的 %s 侧诱导，实际封堵按第二步判定',side=>{
  const ms=opportunities(26,{kind:'bait',side,minute:82})
  expect(ms).toHaveLength(3)
  expect(ms.every(m=>m.minute>64 && m.minute<90)).toBe(true)
  const m=ms.find(k=>k.kind==='duel')!
  expect(m).toBeDefined()
  expect(m.id).toContain(':bait'+side+':')
  expect(timedDefense(m,'seq:1:block')).toBe(true)
  const direction=side==='L'?-1:1
  const run=controlWindow(m,'seq:1:block').run
  expect(run).toBe(direction===1?'左':'右')
  expect(showSide(m,.2,-direction)).toBe(direction)
  expect(showSide(m,.9,-direction)).toBe(-direction)
  expect(ms.some(a=>a.kind!=='duel' && a.kind!=='penalty' && a.kind!=='freeKick')).toBe(true)
})
it('未出场无回合，国家队不消费俱乐部录像',()=>{
  const film={kind:'bait',side:'L',minute:82} as const
  expect(opportunities(0,film)).toHaveLength(0)
  expect(opportunities(90,film,true)).toEqual(opportunities(90,undefined,true))
})
it('首发与替补都预留一次针对录像的逼抢，没有记录不写成针对',()=>{
  expect(opportunities(90).some(m=>m.id.includes(':bait'))).toBe(false)
  const ms=opportunities(90,{kind:'bait',side:'R',minute:68})
  expect(ms.filter(m=>m.id.includes(':baitR:'))).toHaveLength(1)
  expect(ms.find(m=>m.kind==='duel')?.id).toMatch(/^km:defense:retry:/)
})
