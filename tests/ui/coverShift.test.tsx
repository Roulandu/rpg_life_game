import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {KickCloseup} from '../../src/ui/screens/matchday/KickCloseup'
import {OpponentRead} from '../../src/ui/screens/matchday/OpponentRead'
import {KeyMomentModal} from '../../src/ui/screens/matchday/KeyMomentModal'
import {IDLE_PLAYBACK} from '../../src/store/livePlayback'

it('射手落脚时扬起草屑，实战不标出方向答案',()=>{
  const props={direction:-1,turn:.2,defense:false,blind:true,hit:false}
  const v=render(<KickCloseup {...props}/>)
  expect(screen.queryByLabelText('支撑脚踏地')).toBeNull()
  v.rerender(<KickCloseup {...props} turn={.9}/>)
  expect(screen.getByLabelText('支撑脚踏地')).toBeVisible()
  expect(screen.queryByText('支撑脚 · 左')).toBeNull()
})
it('下一轮对手读到传中时出击的动作',()=>{
  const {world,report}=playToKeyMoments()
  const m=report.keyMoments![0]
  Object.assign(m,{minute:82,id:'km:defense:cross:retry:lanes:craft:20',kind:'save',directed:true,
    sequence:['seq:1:block@70,57,65,43,51'],outcome:{optionId:'seq:1:block@70,57,65,43,51'}})
  Object.assign(report,{userPlayed:true,status:'final',keyMoments:[m]})
  render(<OpponentRead world={world}/>)
  expect(screen.getByLabelText('对手的录像室')).toHaveTextContent(/82′.*传中.*右/)
})
it('进球后优先展示庆祝和继续，判定细节靠后',()=>{
  const {report}=playToKeyMoments()
  const m=report.keyMoments![0]
  Object.assign(m,{outcome:{goal:true,success:true,textZh:'进球了',optionId:'shoot',moraleDelta:1,coachDelta:1,ratingDelta:.5}})
  render(<KeyMomentModal match={report} playback={{...IDLE_PLAYBACK,phase:'result',resultMomentId:m.id}}
    acting={false} onChoose={vi.fn()} onSkip={vi.fn()} onContinue={vi.fn()}/>)
  const next=screen.getByText('继续比赛')
  expect(next.compareDocumentPosition(screen.getByText('判定详情'))&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})
