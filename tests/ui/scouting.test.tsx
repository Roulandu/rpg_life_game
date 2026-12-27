import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { NextMatchPanel } from '../../src/ui/screens/dashboard/NextMatchPanel'
import { buildDashboardData } from '../../src/ui/screens/dashboard/dashboardData'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('首页下一场展开球探报告，明确样本、被针对的打法和可利用的空当', () => {
  const world = readyWorld()
  world.office!.scouting = ['a', 'b'].map(match => ({ match, shots: 3, passes: 1 }))
  const data = buildDashboardData(world)
  renderWithRouter(<NextMatchPanel {...data} world={world} />)
  const toggle = screen.getByRole('button', { name: /球探报告/ })
  fireEvent.click(toggle)
  expect(screen.getByText(/近 2 场.*单干 6.*传球 2/)).toBeVisible()
  expect(screen.getByText(/夹击.*传切/)).toBeVisible()
  fireEvent.click(toggle)
  expect(screen.queryByText(/夹击.*传切/)).toBeNull()
})
