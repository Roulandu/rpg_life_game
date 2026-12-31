import {it,expect,vi} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {advanceLiveMinute} from '../../src/engine/liveMinute'
import {resolveKeyMoment,autoResolveKeyMoments} from '../../src/engine/keyMoments'
import {playbackPhaseFor} from '../../src/store/livePlayback'
import * as beats from '../../src/engine/matchBeats'
import * as goals from '../../src/engine/matchGoals'
import {exportWorld,importWorld} from '../../src/db'
import {keeperPose} from '../../src/domain'

function setup(minute:number,role:'goal'|'assist'|'auto'='goal') {
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const user=w.players[w.playerId]
  user.position='ST'
  w.office!.pitch={mode:role==='auto'?'auto':'manual',memories:[]}
  Object.assign(r,{userStarted:minute<70,userMinutes:minute<70?90:20,currentMinute:minute-1,keyMoments:[]})
  const original=beats.buildBeats
  const carrierId=role==='assist'?r.lineups![side].find(p=>p.id!==user.id)!.id:user.id
  const stub=vi.spyOn(beats,'buildBeats').mockImplementationOnce(input=>({...original(input),goalSide:side,carrierId}))
  const scorer=vi.spyOn(goals,'pickScorer').mockReturnValueOnce(w.players[carrierId])
  const assist=vi.spyOn(goals,'pickAssister').mockReturnValueOnce(role==='assist'?user:null)
  const before=r.goals.length
  const shots=r.stats![side].shots
  const res=advanceLiveMinute(w)
  stub.mockRestore()
  scorer.mockRestore()
  assist.mockRestore()
  return {w,r,before,side,res,shots} as const
}

it.each([false,true])('登场一分钟内的扳平或反超机会由本人处理，保存重进，命中 %s',win=>{
  const {w,r,before,side,res,shots}=setup(70)
  expect(res?.paused).toBe(true)
  expect(r.goals).toHaveLength(before)
  expect(playbackPhaseFor(r)).toBe('awaiting')
  const restored=importWorld(exportWorld(w))
  const report=restored.lastMatch!
  const m=report.keyMoments![0]
  expect(m.minute).toBe(70)
  expect(m.titleZh).toContain('第一脚')
  const x=keeperPose(m,88).direction>0?39:61
  const id='shoot@'+(win?x:5)+',16,72,88,50'
  expect(resolveKeyMoment(restored,m.id,id,{directed:true,advance:false})).toBeTruthy()
  expect(report.goals).toHaveLength(before+Number(win))
  expect(report.stats![side].shots).toEqual(shots+1)
  expect(report.userGoals).toBe(r.userGoals+Number(win))
  expect(resolveKeyMoment(restored,m.id,id)).toBeNull()
})
it('助攻也先停住，半场触球后才写比分，托管可正常踢完',()=>{
  const {w,r,res,before}=setup(45,'assist')
  expect(res?.paused).toBe(true)
  expect(r.goals).toHaveLength(before)
  expect(r.keyMoments![0].options.some(o=>o.assistOnSuccess)).toBe(true)
  autoResolveKeyMoments(w)
  expect(r.currentMinute).toBe(90)
  expect(r.halfTimeHomeGoals).toBe(r.goals.filter(g=>g.side==='home'&&g.minute<=45).length)
})
it('自动模式保留模拟进球',()=>{
  const {res,r,before}=setup(90,'auto')
  expect(res?.paused).toBe(false)
  expect(r.goals).toHaveLength(before+1)
})
