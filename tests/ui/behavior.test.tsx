import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { useGameStore } from '../../src/store'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('生涯展开八条形成条件和效果，保留初始特质', () => {
  const world = readyWorld()
  world.players[world.playerId].traits = ['大心脏']
  useGameStore.setState({ world })
  renderWithRouter(<ProfileScreen />)
  fireEvent.click(screen.getByRole('button', { name: /行为特质/ }))
  expect(screen.getByText('大心脏')).toBeInTheDocument()
  for (const name of ['大场面先生', '终场杀手', '禁区之狐', '独狼', '中场指挥官', '玻璃人', '更衣室领袖', '逆境之王']) {
    expect(screen.getByText(name)).toBeInTheDocument()
  }
  expect(screen.getByText(/第 80 分钟/)).toBeVisible()
  expect(screen.getByText(/伤病风险/)).toBeVisible()
})
