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
