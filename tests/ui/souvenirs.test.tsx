import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { advanceWeek } from '../../src/engine/turn'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { PLAN, readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('荣誉室可选择对手，交换一次后在球衣柜查看', async () => {
  const world = advanceWeek(readyWorld(4), PLAN).world
  useGameStore.setState({ world, saveId: 'shirt:collection' })
  renderWithRouter(<ProfileScreen />)
  fireEvent.click(screen.getByRole('button', { name: /荣誉室/ }))
  const button = screen.getByRole('button', { name: '交换球衣' })
  expect(button).toBeDisabled()
  const player = world.office!.souvenirs!.offer!.options[1]
  fireEvent.change(screen.getByLabelText('选择交换球衣的对手'), { target: { value: player.id } })
  fireEvent.click(button)
  fireEvent.click(await screen.findByRole('button', { name: '球衣 · 1' }))
  expect(screen.queryByLabelText('选择交换球衣的对手')).toBeNull()
  expect(screen.getByText(new RegExp(player.name + '.*' + player.number + ' 号'))).toBeVisible()
})
