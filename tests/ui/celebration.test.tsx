import { expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { resolveKeyMoment } from '../../src/engine'
import { advanceLiveMatch } from '../../src/engine/liveMatch'
import { startWeek } from '../../src/engine/turn'
import { useGameStore } from '../../src/store'
import { Celebration } from '../../src/ui/screens/matchday/Celebration'
import { PLAN, readyWorld } from '../fixtures/matchday'

it('普通进球也可在暂停时选择，已选后展示反馈，隐藏不满足条件的操作', async () => {
  const world = startWeek(readyWorld(1), PLAN).world
  const m = advanceLiveMatch(world)!
  resolveKeyMoment(world, m.keyMoments![0].id, 'shoot', { advance: false })
  delete m.goals[0].fromKeyMoment
  useGameStore.setState({ world, saveId: 'celebrate:ui' })
  render(<Celebration fixture={m.fixtureId} />)
  expect(screen.queryByText('致敬老东家')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /拒绝庆祝/ }))
  expect(await screen.findByText(/已选择.*拒绝庆祝/)).toBeVisible()
  expect(screen.queryByRole('button', { name: /激情庆祝/ })).toBeNull()
})

import {KeyMomentModal} from '../../src/ui/screens/matchday/KeyMomentModal'
import {IDLE_PLAYBACK} from '../../src/store/livePlayback'
import {vi} from 'vitest'
import {within} from '@testing-library/react'
it('关键球继续按钮与庆祝在同一操作栏内，选择后保持栏位',async()=>{
  const world=startWeek(readyWorld(1),PLAN).world
  const m=advanceLiveMatch(world)!
  const k=m.keyMoments![0]
  resolveKeyMoment(world,k.id,'shoot',{advance:false})
  useGameStore.setState({world,saveId:'celebrate:goal'})
  render(<KeyMomentModal match={m} playback={{...IDLE_PLAYBACK,phase:'result',resultMomentId:k.id}}
    acting={false} onChoose={vi.fn()} onSkip={vi.fn()} onContinue={vi.fn()}/>)
  const panel=within(screen.getByRole('group',{name:'进球庆祝与继续'}))
  expect(screen.getByLabelText('进球庆祝与继续')).toHaveAttribute('data-flow','inline')
  const next=panel.getByRole('button',{name:'继续比赛'})
  const dock=screen.getByLabelText('进球庆祝与继续')
  dock.scrollIntoView=vi.fn()
  fireEvent.click(panel.getByRole('button',{name:/激情庆祝/}))
  expect(await panel.findByText(/已选择.*激情庆祝/)).toBeVisible()
  expect(panel.getByRole('button',{name:'继续比赛'})).toBe(next)
  expect(dock.scrollIntoView).toHaveBeenCalledWith({block:'nearest'})
})
