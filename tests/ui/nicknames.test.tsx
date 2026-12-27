import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { useGameStore } from '../../src/store'
import { advanceWeek } from '../../src/engine/turn'
import { PLAN, readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('生涯档案可展开外号来历与进球分钟', () => {
  const world = advanceWeek(readyWorld(4), PLAN).world
  useGameStore.setState({ world })
  renderWithRouter(<ProfileScreen />)
  fireEvent.click(screen.getByRole('button', { name: /球迷外号.*双响炮/ }))
  expect(screen.getByText(/63′、72′/)).toBeVisible()
  expect(screen.getByText(/首次叫响/)).toBeVisible()
})
