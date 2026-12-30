import { expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { showFootballScreen } from './footballScreens'
import { readyWorld } from '../fixtures/matchday'

it('周中收入减团队开销，未入账数额独立可见', () => {
  const w = readyWorld()
  Object.assign(w.finance, { pendingIncome: 23000, pendingExpenses: 1000 })
  showFootballScreen('finance', w)
  expect(screen.getByText(/本周待结算/)).toHaveTextContent('£220')
  expect(screen.queryByText(/月报|税费/)).toBeNull()
})
