import {beforeEach,it,expect} from 'vitest'
import {clearStore} from '../fixtures/storeHarness'
import {starterOptions} from '../fixtures/career'
import {createDaySlice} from '../../src/store/daySlice'
import {useGameStore} from '../../src/store'

beforeEach(clearStore)
it('伤停快进到完赛时优先回报本场结果',async()=>{
  const state=useGameStore.getState
  await state().createCareer(starterOptions())
  const w=state().world!
  w.players[w.playerId].injury={kind:'拉伤',severity:2,daysLeft:20}
  const days=createDaySlice(useGameStore.setState,state,useGameStore)
  for(let i=0;i<8;i++){
    const fast=await days.advanceToNextEvent()
    if(fast?.stopReason==='matchday')break
  }
  const r=state().world!.lastMatch!
  expect(r).toMatchObject({status:'final',userPlayed:false})
  expect(state().notice).toContain(r.homeName+' '+r.homeGoals+' – '+r.awayGoals+' '+r.awayName)
  expect(state().notice).toMatch(/因伤未登场/)
  expect(state().notice).not.toContain('本周没有比赛')
})
