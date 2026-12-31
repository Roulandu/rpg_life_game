import { afterEach, it, expect, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { playToKeyMoments } from '../fixtures/matchday'
import { KeyMomentModal } from '../../src/ui/screens/matchday/KeyMomentModal'
import { IDLE_PLAYBACK } from '../../src/store/livePlayback'

afterEach(cleanup)

it('关键回合间跳过两粒进球，逐球选择并还原当时比分',()=>{
  const {report:r}=playToKeyMoments()
  r.goals=[10,69,72].map((minute,i)=>({minute,side:i?'away':'home',scorerId:'s'+i,scorerName:'射手'+minute}))
  r.homeGoals=1;r.awayGoals=2
  const [first,next]=r.keyMoments!
  Object.assign(first,{minute:66,outcome:{success:true}})
  next.minute=78
  r.currentMinute=78
  render(<KeyMomentModal match={r} playback={{...IDLE_PLAYBACK,phase:'awaiting'}} acting={false}
    onChoose={vi.fn()} onSkip={vi.fn()} onContinue={vi.fn()}/>)
  expect(screen.getByLabelText('刚才的进球')).toHaveTextContent('69′')
  expect(screen.getByLabelText('刚才的进球')).not.toHaveTextContent('10′')
  fireEvent.click(screen.getByRole('button',{name:/回放.*69′/}))
  expect(screen.getByLabelText('刚才的进球')).toHaveTextContent(/射手69.*1–1/)
  fireEvent.click(screen.getByRole('button',{name:/回放.*72′/}))
  expect(screen.getByLabelText('刚才的进球')).toHaveTextContent(/射手72.*1–2/)
})
