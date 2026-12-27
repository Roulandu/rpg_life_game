import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { TeamScreen } from '../../src/ui/screens/TeamScreen'
import { renderWithRouter } from './renderScreen'
import { readyWorld } from '../fixtures/matchday'

it('队伍页申请袖标并选择下一场领导职责', async () => {
  const world = readyWorld()
  if (world.office?.captaincy) world.office.captaincy.apps = 12
  for (const r of Object.values(world.relationships)) r.trust = 80
  useGameStore.setState({ world, saveId: 'captain:ui' })
  renderWithRouter(<TeamScreen />)
  fireEvent.click(screen.getByRole('button', { name: /队长袖标/ }))
  fireEvent.click(screen.getByRole('button', { name: '申请担任队长' }))
  fireEvent.click(await screen.findByRole('button', { name: '鼓舞队友' }))
  expect(await screen.findByText(/下次带队.*鼓舞队友/)).toBeVisible()
})
