import {it,expect,vi,afterEach} from 'vitest'
import {act,render,screen,fireEvent,renderHook} from '@testing-library/react'
import {useWindup} from '../../src/ui/screens/matchday/KeeperRead'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'

afterEach(()=>vi.restoreAllMocks())
it('减速和恢复从原帧连续计时，不跳帧也不倒退',()=>{
  let frame:FrameRequestCallback=()=>{}
  vi.spyOn(window,'requestAnimationFrame').mockImplementation(cb=>{frame=cb;return 1})
  const hook=renderHook(()=>useWindup(20))
  const tick=(ms:number)=>act(()=>frame(ms))
  tick(0)
  tick(400)
  expect(hook.result.current.phase).toBe(20)
  act(()=>hook.result.current.focus(true))
  tick(800)
  expect(hook.result.current.phase).toBe(28)
  act(()=>hook.result.current.focus(false))
  tick(1000)
  expect(hook.result.current.phase).toBe(38)
})
it.each([
  ['save','close','block'],['save','cross','block'],['save','rush','anticipate'],
  ['duel','retry','link'],['duel','retry','block'],['headerDuel','air','shoot'],
] as const)('长按 %s %s %s 在场内显示减速和出手提示，取消不提交',(kind,scene,action)=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind,id:'km:defense:'+scene+':retry:lanes:craft:tempo:readback:cinema:livefoot:4'}
  if(kind==='save')moment.duel!.field!.role='GK'
  const submit=vi.fn()
  render(<DuelPitch moment={moment} option={{...moment.options[0],id:'seq:1:'+action}} awake={false} submit={submit}/>)
  const pitch=screen.getByLabelText('滑动选边，松手行动')
  const drag=(clientX:number)=>({clientX,clientY:150,buttons:1,pointerId:1})
  fireEvent.pointerDown(pitch,drag(170))
  fireEvent.pointerMove(pitch,drag(230))
  expect(pitch).toHaveTextContent(/慢动作.*右侧/)
  expect(pitch).toHaveTextContent(/等一等|松手/)
  fireEvent.pointerMove(pitch,drag(100))
  expect(pitch).toHaveTextContent(/慢动作.*左侧/)
  fireEvent.pointerCancel(pitch,drag(100))
  expect(pitch).not.toHaveTextContent('慢动作')
  expect(submit).not.toHaveBeenCalled()
})


import {PitchGesture} from '../../src/ui/screens/matchday/PitchGesture'
it('按住时切换到定格，收手也能恢复原来的播放速度',()=>{
  const focus=vi.fn()
  const view=render(<PitchGesture clock={{focus,delta:0,margin:8,verb:'扑救'}} commit={vi.fn()}>球场</PitchGesture>)
  const pitch=screen.getByLabelText('滑动选边，松手行动')
  fireEvent.pointerDown(pitch,{clientX:80,clientY:72,pointerId:1})
  fireEvent.pointerMove(pitch,{clientX:120,clientY:72,pointerId:1})
  expect(pitch).toHaveTextContent('松手扑救')
  view.rerender(<PitchGesture commit={vi.fn()}>球场</PitchGesture>)
  fireEvent.pointerCancel(pitch,{clientX:120,clientY:72,pointerId:1})
  expect(focus.mock.calls).toEqual([[true],[false]])
})
