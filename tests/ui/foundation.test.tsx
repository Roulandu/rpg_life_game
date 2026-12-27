import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { OfficeScreen } from '../../src/ui/screens/OfficeScreen'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

it('职业中心可建球场、办学并展示毕业规则和累计支出', async () => {
  const world = readyWorld()
  world.finance.balance = 1000000
  useGameStore.setState({ world, saveId: 'foundation', busy: false })
  renderWithRouter(<OfficeScreen />)
  try {
    fireEvent.click(screen.getByRole('button', { name: /足球公益/ }))
    fireEvent.click(screen.getByRole('button', { name: /^修建球场/ }))
    await screen.findByText(/球场已建成/)
    fireEvent.click(screen.getByRole('button', { name: /创办足球学校/ }))
    expect(await screen.findByText(/学校已开办/)).toBeTruthy()
    expect(screen.getByText(/累计投入 £7,500/)).toBeTruthy()
    expect(useGameStore.getState().world!.finance.balance).toBe(250000)
  } finally {
    cleanup()
    resetUiStore()
  }
})
