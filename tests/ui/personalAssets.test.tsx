import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useGameStore } from '../../src/store'
import { PersonalAssets } from '../../src/ui/screens/finance/PersonalAssets'
import { readyWorld } from '../fixtures/matchday'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

it('欠款期间禁买，处置前列出冲抵额和可用现金', () => {
  const world = readyWorld()
  const actOnCareer = vi.fn()
  useGameStore.setState({ world, actOnCareer })
  world.finance.debt = 200000
  world.finance.balance = 0
  world.finance.personalAssets = [{ id: 'asset:test', kind: 'car', value: 450000 }]
  render(<PersonalAssets world={world} />)
  expect(screen.getByText(/偿还 £2,000.*到账 £2,500/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /购入小公寓/ })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /出售跑车/ }))
  expect(actOnCareer).toHaveBeenCalledWith({ type: 'sellAsset', id: 'asset:test' })
})