import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { NarrativeBudgetFields } from '../../src/ui/screens/settings/NarrativeBudgetFields'
import { useGameStore } from '../../src/store/gameStore'
import { readyWorld } from '../fixtures/matchday'

const initial = useGameStore.getState()
afterEach(() => {
  cleanup()
  useGameStore.setState(initial, true)
})

it('流式周报整行可点，给触控留足 44 像素且不改费用预算', () => {
  const updateSettings = vi.fn()
  const world = readyWorld(42)
  world.settings.aiBudgetUsd = 2
  useGameStore.setState({ world, updateSettings })
  render(<NarrativeBudgetFields settings={world.settings} />)
  const box = screen.getByRole('checkbox', { name: /周报流式显示/ })
  const label = box.closest('label')!
  expect(label).toHaveClass('min-h-11')
  fireEvent.click(screen.getByText(/周报流式显示/))
  expect(updateSettings).toHaveBeenCalledExactlyOnceWith({ streamNarrative: true })
  expect(screen.getByRole('spinbutton')).toHaveValue(2)
})
