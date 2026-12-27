import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { advanceWeek } from '../../src/engine/turn'
import { useGameStore } from '../../src/store'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { PLAN, readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('球柜能展开纪念球，查看第三球的时刻和关键选择', () => {
  const world = advanceWeek(readyWorld(93), PLAN).world
  useGameStore.setState({ world, saveId: 'ball:ui' })
  renderWithRouter(<ProfileScreen />)
  fireEvent.click(screen.getByRole('button', { name: /荣誉室/ }))
  fireEvent.click(screen.getByRole('button', { name: /纪念球 · 1/ }))
  fireEvent.click(screen.getByText('回看 3 粒进球'))
  expect(screen.getByText('回看 3 粒进球').closest('.max-h-80.overflow-y-auto')).toBeNull()
  expect(screen.getByText(/64′.*4–2/)).toBeVisible()
  expect(screen.getByText(/点球点前.*推射死角/)).toBeVisible()
})
