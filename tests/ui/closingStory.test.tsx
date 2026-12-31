import { afterEach, it, expect, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { academyTrial, controlWindow, touchTarget, type KeyMoment } from '../../src/domain'
import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'
import { LiveMatchStage } from '../../src/ui/screens/matchday/LiveMatchStage'
import { playToKeyMoments } from '../fixtures/matchday'
import { playbackFor } from '../../src/store/livePlayback'

afterEach(cleanup)
vi.mock('../../src/ui/screens/matchday/PitchMap',()=>({PitchMap:()=> <div>场地直播</div>}))

it('扑救后出球的两步可独立回放，不改比分和手操输入', () => {
  const m: KeyMoment = { ...academyTrial(2,'shield',true), kind:'save', id:'km:defense:close:retry:lanes:1' }
  m.duel!.field!.role = 'GK'
  const id = 'seq:1:block'
  m.sequence = [id+'@'+touchTarget(m,id).x+',57,65,'+controlWindow(m,id).timing+',50','seq:2:launch@24,42,58,100,50']
  const before = JSON.stringify(m)
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('传球复盘 · 封堵与空当')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:/第 1 步.*封堵线路/}))
  expect(screen.getByLabelText('来球轨迹与我的移动路线')).toBeVisible()
  expect(screen.queryByLabelText('传球复盘 · 封堵与空当')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:/第 2 步.*直塞反击/}))
  expect(screen.getByLabelText('传球复盘 · 封堵与空当')).toBeVisible()
  expect(JSON.stringify(m)).toBe(before)
})

it('终场的完成按钮排在场地直播之前，支持一次确认', () => {
  const {world, report} = playToKeyMoments()
  const finish = vi.fn()
  report.currentMinute = 90
  render(<LiveMatchStage world={world} club={world.clubs[world.clubId]} match={report}
    playback={{...playbackFor(world),phase:'ended'}} acting={false} onFinish={finish}
    onJump={vi.fn()} onPause={vi.fn()} onResume={vi.fn()} onSpeed={vi.fn()}/>)
  const done = screen.getByRole('button',{name:'完成比赛'})
  expect(done.compareDocumentPosition(screen.getByText('场地直播')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(done)
  expect(finish).toHaveBeenCalledOnce()
})

import { KeyMomentModal } from '../../src/ui/screens/matchday/KeyMomentModal'

it('第 70 分钟失球后可以当场重练，正式比分、原动作与出场记录不变', () => {
  const {world,report} = playToKeyMoments()
  const moment: KeyMoment = { ...academyTrial(3,'shield',true),kind:'save',minute:70,id:'km:defense:close:line:70' }
  moment.duel!.field!.role = 'GK'
  delete moment.sequence
  moment.options = [{ ...moment.options[0], id:'reflex', goalOnSuccess:false, labelZh:'飞身扑救' }]
  moment.outcome = { optionId:'reflex@30,57,65,94,50', success:false, textZh:'没能挡住射门', goal:false,assist:false,
    ratingDelta:-.7,coachDelta:-.5,moraleDelta:-1 }
  report.keyMoments = [moment]
  report.currentMinute = 70
  const before = JSON.stringify(report)
  const choose = vi.fn()
  render(<KeyMomentModal match={report} playback={{...playbackFor(world),phase:'result',resultMomentId:moment.id}}
    acting={false} onChoose={choose} onSkip={vi.fn()} onContinue={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button',{name:/重练这次失球/}))
  fireEvent.click(screen.getByRole('button',{name:'扑向右侧'}))
  expect(screen.getByText(/练习结果/)).toBeVisible()
  expect(choose).not.toHaveBeenCalled()
  expect(JSON.stringify(report)).toBe(before)
})


it('终场先看真实高光与对手，允许点分钟切换动作', () => {
  const {world,report} = playToKeyMoments()
  const first = academyTrial(2,'burst',false)
  const finish = { optionId:'x', textZh:'第一个实际动作', success:true,goal:true,assist:false,
    ratingDelta:.5,coachDelta:1,moraleDelta:1 }
  report.keyMoments = [{...first,minute:33,directed:true,outcome:finish},
    {...first,id:'another',minute:68,directed:true,outcome:{...finish,goal:false,success:false,textZh:'第二个实际动作'}}]
  report.currentMinute = 90
  render(<LiveMatchStage world={world} club={world.clubs[world.clubId]} match={report}
    playback={{...playbackFor(world),phase:'ended'}} acting={false} onFinish={vi.fn()}
    onJump={vi.fn()} onPause={vi.fn()} onResume={vi.fn()} onSpeed={vi.fn()}/>)
  const reel = screen.getByLabelText('我的九十分钟')
  expect(reel).toHaveTextContent('第一个实际动作')
  fireEvent.click(screen.getByRole('button',{name:/68′.*失手/}))
  expect(reel).toHaveTextContent('第二个实际动作')
})


import { useGameStore } from '../../src/store'
import { KeyMomentCard } from '../../src/ui/screens/matchday/KeyMomentCard'
it('换一场球后记得上次决定的分钟与执行情况，不混入当前比分', () => {
  const { world,report } = playToKeyMoments()
  const active = report.keyMoments![0]
  active.plan = 'solo'
  active.sequence = []
  const state = useGameStore.getState()
  world.office!.pitch = { mode:'manual', route:'solo', club:world.clubId, memories:[{
    match:'yesterday', season:world.season, club:world.clubId, minute:76, line:'我上一次的射门',response:'教练的建议',
    kept:true,success:false,reaction:'retry',next:'solo',
  }] }
  useGameStore.setState({world})
  try {
    render(<KeyMomentCard active={active} acting={false} onChoose={vi.fn()} onSkip={vi.fn()}/>)
    expect(screen.getByLabelText('上场约定')).toHaveTextContent(/76′.*守约.*没打成/)
  } finally { useGameStore.setState(state,true) }
})
