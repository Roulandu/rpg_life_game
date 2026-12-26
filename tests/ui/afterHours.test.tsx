import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useGameStore } from '../../src/store'
import { WeekPlannerModal } from '../../src/ui/components/WeekPlannerModal'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('周计划写明公益和训练营的重复费用，可保存选择', async () => {
  const world = readyWorld()
  useGameStore.setState({ world, saveId: 'save:test', hydrated: true, saves: [] })
  renderWithRouter(<WeekPlannerModal open world={world} onClose={vi.fn()} />)
  expect(screen.getByRole('button', { name: /社区公益.*£150/ })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /专项训练营.*£300/ }))
  expect(screen.getByText(/每周重复/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '只保存本周安排' }))
  await waitFor(() => expect(useGameStore.getState().world?.weekPlan.extra).toBe('camp'))
})