import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { TeamScreen } from '../../src/ui/screens/TeamScreen'
import { renderWithRouter } from './renderScreen'
import { readyWorld } from '../fixtures/matchday'

it('队伍页按球员编号选择搭档，显示专属配合的解锁门槛', async () => {
  const world = readyWorld()
  useGameStore.setState({ world, saveId: 'duo:ui' })
  renderWithRouter(<TeamScreen />)
  fireEvent.click(screen.getByRole('button', { name: /黄金搭档/ }))
  const picker = screen.getByRole('combobox', { name: /合练队友/ })
  const id = world.clubs[world.clubId].squadIds.find(i => world.players[i].position === 'ST')!
  fireEvent.change(picker, { target: { value: id } })
  fireEvent.click(screen.getByRole('button', { name: '确认合练搭档' }))
  expect(await screen.findByText(/默契 0\/100/)).toBeVisible()
  expect(screen.getByText(/30 点/)).toBeVisible()
  expect(useGameStore.getState().world!.office!.duo!.active).toBe(id)
})
