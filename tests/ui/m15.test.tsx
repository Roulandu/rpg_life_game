import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { ProfileGrowth } from '../../src/ui/screens/profile/ProfileGrowth'
import { MoveSlotPicker } from '../../src/ui/screens/moves/MoveSlotPicker'
import { specializationCandidates } from '../../src/ui/screens/moves/moveView'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)
it('成长页展示自选、随机和实战三层，计划可查特训收益与门槛', () => {
  const world = readyWorld()
  const p = world.players[world.playerId]
  render(<ProfileGrowth world={world} user={p} />)
  expect(screen.getByText(/核心踢法/)).toHaveTextContent('技术型')
  expect(screen.getByText(/后天觉醒/)).toHaveTextContent('0 / 3')
  render(<MoveSlotPicker user={p} active={specializationCandidates(p)[0].id} onSelect={() => {}} />)
  expect(screen.getByText(/预计收益/)).toHaveTextContent('综合能力')
})
