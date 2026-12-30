import { afterEach, expect } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { FinanceScreen, OfficeScreen } from '../../src/ui'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

afterEach(() => { cleanup(); resetUiStore() })

export function showFootballScreen(page: 'finance' | 'office', world = readyWorld()) {
  useGameStore.setState({ world, saveId: 'career' })
  renderWithRouter(page === 'finance' ? <FinanceScreen /> : <OfficeScreen />)
}

export function verifyRetiredLabel(label: string) {
  showFootballScreen('office')
  expect(screen.queryByText(new RegExp(label))).toBeNull()
  expect(screen.getByRole('button', { name: /专项训练营/ })).toBeVisible()
}
