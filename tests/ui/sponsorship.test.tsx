import { expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { showFootballScreen } from './footballScreens'
import { readyWorld } from '../fixtures/matchday'

it('现有代言无履约操作或违约威胁', () => {
  const w = readyWorld()
  w.finance.sponsorships.push({ name: '球场边', weekly: 14000, endSeason: w.season })
  showFootballScreen('office', w)
  expect(screen.getByText(/球场边/)).toBeVisible()
  expect(screen.queryByText(/违约金|见面会|广告拍摄/)).toBeNull()
  expect(screen.queryByRole('button', { name: '签署代言' })).toBeNull()
})
