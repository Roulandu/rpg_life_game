import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { renderWithRouter } from './renderScreen'
import { readyWorld } from '../fixtures/matchday'

it('生涯展开一生之敌，显示独立身份、交锋和国家队合作', () => {
  const world = readyWorld()
  useGameStore.setState({ world })
  renderWithRouter(<ProfileScreen />)
  fireEvent.click(screen.getByRole('button', { name: /一生之敌/ }))
  expect(screen.getByText(/下次交手/)).toBeVisible()
  expect(screen.getByText(/交锋战绩/)).toBeVisible()
  expect(screen.getByText(/国家队并肩/)).toBeVisible()
  expect(screen.getByText(world.players[world.office!.rival!.id].nameZh)).toBeVisible()
})
