import { beforeEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store'
import { readyWorld } from '../fixtures/matchday'
import { clearStore } from '../fixtures/storeHarness'

beforeEach(clearStore)
const state=useGameStore.getState
function hurt(daysLeft=2) {
  const w=readyWorld()
  Object.assign(w,{week:5,day:3})
  w.players[w.playerId].injury={kind:'拉伤',severity:2,daysLeft}
  useGameStore.setState({world:w,saveId:'recover'})
  return w
}

it('缺席周三比赛后继续到康复，精确统计平静日，存档可恢复',async()=>{
  const w=hurt()
  w.eventMemory.injury_concern=30
  const fast=await state().advanceRehab()
  expect(fast?.days[0].match).toMatchObject({status:'final',userPlayed:false})
  expect(fast?.days).toHaveLength(2)
  expect(fast?.quietDays).toBe(0)
  expect(state().notice).toContain('伤愈')
  await state().loadGame('recover')
  expect(state().world?.day).toBe(5)
  expect(state().world?.players[w.playerId].injury).toBeFalsy()
})

it('缺席比赛当天产生的队医建议不能被比赛日标记掩盖',async()=>{
  hurt()
  const fast=await state().advanceRehab()
  expect(fast?.days).toHaveLength(1)
  expect(fast?.days[0].event).toMatchObject({templateId:'injury_concern',blocking:true})
  expect(state().notice).toContain('待办')
  expect(state().world?.day).toBe(4)
})

it('比赛晨间伤愈要停在现场',async()=>{
  hurt(1)
  const fast=await state().advanceRehab()
  expect(fast?.days[0].live).toBe(true)
  expect(state().world?.day).toBe(3)
})

it('取消康复不写入部分比赛，健康球员不推进',async()=>{
  const w=hurt(46)
  const run=state().advanceRehab()
  state().cancelFastForward()
  expect(await run).toBeNull()
  w.players[w.playerId].injury=null
  expect(await state().advanceRehab()).toBeNull()
  expect(state().world).toBe(w)
  expect(state().busy).toBe(false)
})

it('已有待决定事件不直接跳过',async()=>{
  const w=hurt(46)
  Object.assign(w.events,{decision:{status:'open',blocking:true,season:w.season}})
  await state().advanceRehab()
  expect(state().world).toBe(w)
  expect(state().notice).toContain('待办')
})
