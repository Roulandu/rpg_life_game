import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { TeamScreen } from '../../src/ui/screens/TeamScreen'
import { renderWithRouter } from './renderScreen'
import { readyWorld } from '../fixtures/matchday'

it('在队伍页查看主帅偏好，承接角色计划后显示有效课程', async () => {
  const world = readyWorld()
  useGameStore.setState({ world, saveId: 'coach:ui' })
  renderWithRouter(<TeamScreen />)
  fireEvent.click(screen.getByRole('button', { name: /教练哲学/ }))
  expect(screen.getByText(/看重.+选人评分 [+-]?\d/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '接受角色转型计划' }))
  expect(await screen.findByText(/已完成 0\/6 课/)).toBeVisible()
  expect(useGameStore.getState().world?.office?.coaching?.plans[0].id).toBe(world.clubs[world.clubId].coach.id)
})
