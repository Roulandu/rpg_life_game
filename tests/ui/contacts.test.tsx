import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { careerAction } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { OfficeScreen } from '../../src/ui'
import { readyWorld } from '../fixtures/matchday'

it('职业中心按身份提供对话和共同回忆，信任度保留一位小数', () => {
  const world = readyWorld(42)
  const coach = Object.values(world.relationships).find(r => r.role === 'coach')!
  careerAction(world, { type: 'listen', id: coach.id })
  coach.trust = 64.19999999999
  useGameStore.setState({ world })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByRole('button', { name: '听听' + coach.nameZh + '的建议' })).toBeDisabled()
  expect(screen.getByText(/信任 64.2 · 紧张/)).toBeVisible()
  const rivals = Object.values(world.relationships).filter(r => r.role === 'teammate' &&
    world.players[r.id.slice('rel:teammate:'.length)].position === world.players[world.playerId].position)
  expect(rivals.length).toBeGreaterThan(0)
  for (const rival of rivals) expect(screen.getByText(rival.nameZh + ' · 同位置竞争对手')).toBeVisible()
  expect(screen.getByText(/名宿导师/)).toBeVisible()
  expect(screen.getByText(/第 1 周第 1 天 · 对话/)).toBeInTheDocument()
})