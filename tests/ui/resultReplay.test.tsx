import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {IDLE_PLAYBACK} from '../../src/store/livePlayback'
import {KeyMomentModal} from '../../src/ui/screens/matchday/KeyMomentModal'

it('亲自进球共用一块回放，切换角度不叠放',()=>{
  const {report:r}=playToKeyMoments()
  const k=r.keyMoments![0]
  k.sequence=undefined
  k.options=[{...k.options[0],id:'shoot',goalOnSuccess:true}]
  Object.assign(k,{directed:true,outcome:{success:true,goal:true,optionId:'shoot@39,16,77,60,50',ratingDelta:.6,moraleDelta:0,coachDelta:1,textZh:'球进了'}})
  render(<KeyMomentModal match={r} playback={{...IDLE_PLAYBACK,phase:'result',resultMomentId:k.id}}
    acting={false} onChoose={vi.fn()} onSkip={vi.fn()} onContinue={vi.fn()}/>)
  expect(screen.getByLabelText(/触球回放/)).toBeVisible()
  expect(screen.queryByLabelText('重看入网演绎')).toBeNull()
  fireEvent.click(screen.getByText('门后镜头'))
  expect(screen.queryByLabelText(/触球回放/)).toBeNull()
  expect(screen.getByLabelText('重看入网演绎')).toBeVisible()
  expect(screen.getByText('继续比赛')).toBeVisible()
})
