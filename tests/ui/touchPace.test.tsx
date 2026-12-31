import {act,render,screen,fireEvent} from '@testing-library/react'
import {it,afterEach,expect,vi} from 'vitest'
import {DuelModes} from '../../src/ui/screens/matchday/DuelModes'
import {SequenceChoices} from '../../src/ui/screens/matchday/SequenceChoices'
import {useWindup} from '../../src/ui/screens/matchday/KeeperRead'
import {LiveInterval} from '../../src/ui/screens/matchday/LiveInterval'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {useGameStore} from '../../src/store'
import {resetUiStore} from './resetStore'
import {worldWithKeyMoments} from './matchdayWorld'

afterEach(()=>{resetUiStore();vi.unstubAllGlobals()})
function Sample(){
  const {phase}=useWindup(20)
  return <output>{phase}</output>
}
function match(){
  const moment:KeyMoment={...academyTrial(2,'burst',false),kind:'bigChance',id:'km:read:carry:lanes:craft:2',sequence:[],plan:'solo'}
  const world=worldWithKeyMoments()
  world.office!.pitch={mode:'manual',memories:[]}
  useGameStore.setState({world})
  return <SequenceChoices moment={moment} acting={false} choose={vi.fn()}/>
}
it('慢镜减速保留当前帧，可切回正常速度',()=>{
  let frame:FrameRequestCallback=()=>{}
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{frame=f;return 1})
  vi.stubGlobal('cancelAnimationFrame',()=>{})
  render(<DuelModes skip={vi.fn()} acting={false}>{match()}<Sample/></DuelModes>)
  const click=(s:string)=>fireEvent.click(screen.getByText(s))
  act(()=>frame(0))
  act(()=>frame(400))
  expect(screen.getByRole('status')).toHaveTextContent('20')
  click('慢镜')
  act(()=>frame(800))
  expect(screen.getByRole('status')).toHaveTextContent('27')
  click('恢复原速')
  act(()=>frame(1200))
  expect(screen.getByRole('status')).toHaveTextContent('47')
})
it('打开过实时区间，本场换回合保留，新比赛恢复默认',()=>{
  const play=(n:number)=><DuelModes key={Math.floor(n/2)} skip={vi.fn()} acting={false}>
    <LiveInterval key={n} tip="看球"><span>时机区域</span></LiveInterval></DuelModes>
  const v=render(play(0))
  fireEvent.click(screen.getByText('显示实时区间'))
  v.rerender(play(1))
  expect(screen.getByText('时机区域')).toBeVisible()
  v.rerender(play(2))
  expect(screen.queryByText('时机区域')).toBeNull()
})
