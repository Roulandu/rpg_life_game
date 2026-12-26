import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store'
import { FinanceScreen, OfficeScreen, StaffScreen } from '../../src/ui'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('财务页能核对结算月、赛季收支与税费', () => {
  const w = readyWorld()
  w.finance.statements = [{ year: 2026, month: 8, season: 2026, income: 300000, expense: 120000, tax: 50000 }]
  useGameStore.setState({ world: w })
  render(<MemoryRouter><FinanceScreen /></MemoryRouter>)
  expect(screen.getByText(/2026 年 8 月/)).toBeInTheDocument()
  expect(screen.getByText(/赛季净额/)).toBeInTheDocument()
  expect(screen.getAllByText(/税费/).length).toBeGreaterThan(0)
})

it('个人团队显示留任与提前解约费用，职业中心提供活动入口', () => {
  const world = readyWorld()
  world.staff = [{ id: 'doctor', name: 'M', nameZh: '队医甲', role: 'doctor', weeklyCost: 10000,
    quality: 80, hiredDay: 1, contractWeeks: 8, approached: true }]
  useGameStore.setState({ world })
  const view = render(<MemoryRouter><StaffScreen /></MemoryRouter>)
  expect(screen.getByRole('button', { name: /留任/ })).toBeInTheDocument()
  expect(screen.getByText(/解约补偿/)).toBeInTheDocument()
  view.rerender(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByRole('button', { name: /社区公益/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /训练营/ })).toBeInTheDocument()
})
