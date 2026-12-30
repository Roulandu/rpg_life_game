import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { careerAction, playDay } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { OfficeScreen } from '../../src/ui'
import { readyWorld } from '../fixtures/matchday'

it('人物页区分待兑现的约定、赛后回应和球迷反馈', () => {
  const world = readyWorld(42)
  const agentContact = Object.values(world.relationships).find(r => r.role === 'agent')!
  careerAction(world, { type: 'visit', id: agentContact.id })
  for (let i = 0; i < 7; i++) playDay(world, { autoResolve: true })
  useGameStore.setState({ world })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText('赛后采访与球迷反馈')).toBeVisible()
  expect(screen.getByRole('button', { name: /兑现约定/ })).toBeVisible()
  expect(screen.getByRole('button', { name: /感谢全队/ })).toBeVisible()
})
