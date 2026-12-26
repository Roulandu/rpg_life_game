import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store'
import { OfficeScreen } from '../../src/ui'
import { readyWorld } from '../fixtures/matchday'
import { playDay } from '../../src/engine'

afterEach(cleanup)

it('冬窗可查两级海外联赛及国际比赛回顾', () => {
  const world = readyWorld(42)
  world.week = 6
  world.day = 3
  playDay(world, { autoResolve: true })
  world.week = 20
  useGameStore.setState({ world })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText(/海外报价 · 冬窗/)).toBeVisible()
  expect(screen.getByText(/国际比赛回顾/)).toBeVisible()
  const country = screen.getByLabelText('查看联赛国家')
  fireEvent.change(country, { target: { value: 'ESP' } })
  fireEvent.change(screen.getByLabelText('查看联赛级别'), { target: { value: '2' } })
  expect(screen.getAllByRole('row')).toHaveLength(21)
})
