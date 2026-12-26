import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Statements } from '../../src/ui/components/Statements'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('月报与赛季报表分列奖金、税费和佣金，保留便士精度', () => {
  const world = readyWorld()
  world.finance.statements = [8, 9].map(month => ({ season: 2026, year: 2026, month, income: 10001,
    expense: 300, tax: 200, details: { bonus: 10001, tax: 200, commission: 100 } }))
  render(<Statements world={world} />)
  expect(screen.getByText('赛季净额 · £194.02', { exact: false })).toBeInTheDocument()
  expect(screen.getByText('奖金 £200.02')).toBeInTheDocument()
  expect(screen.getAllByText('经纪人佣金 £1.00')).toHaveLength(2)
  expect(screen.getByText('税费 £4.00')).toBeInTheDocument()
})