import {it,expect} from 'vitest'
import {interceptShot} from '../../src/engine/goalLine'
import {resolveKeyMoment} from '../../src/engine/keyMoments'
import {controlWindow} from '../../src/domain'
import {playToKeyMoments} from '../fixtures/matchday'

it.each([0,2,4,5])('回追补位早 %i 格，角球、球权和进球只取一个结果',gap=>{
  const {world:w,report:r}=playToKeyMoments()
  w.players[w.playerId].position='CB'
  w.office!.pitch={mode:'manual',memories:[]}
  const own=w.clubId===r.homeId?'home':'away'
  const side=own==='home'?'away':'home'
  const goals=r.goals.length
  const stats={...r.stats![side]}
  const minute=78
  Object.assign(r,{userStarted:true,userMinutes:90,userPosition:'CB',currentMinute:77,keyMoments:[]})
  interceptShot(w,r,minute,{goalSide:side},own)
  const m=r.keyMoments![0]
  const {run,timing,radius}=controlWindow(m,'kick:1:block')
  const id='commit@'+(run==='左'?30:70)+',57,65,'+(timing-radius-3-gap)+',51'
  expect(resolveKeyMoment(w,m.id,id,{advance:false})).toBeTruthy()
  const corner=gap>0 && gap<=4
  expect(r.goals.length).toBe(goals+Number(gap>4))
  expect(r.stats![side].corners).toBe(stats.corners+Number(corner))
  expect(r.stats![side].shots).toBe(stats.shots+1)
  if(corner){
    expect(r.liveState?.possession).toBe(side)
    expect(m.outcome?.textZh).toContain('角球')
    expect(m.outcome?.success).toBe(true)
  }
})
