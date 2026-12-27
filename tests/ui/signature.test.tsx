import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { MovesScreen } from '../../src/ui/screens/MovesScreen'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

it('绝技页选择两招、命名后展示战绩和传授前提', async () => {
  const world = readyWorld()
  world.players[world.playerId].moves = ['mv_rainbow', 'mv_chip_over_keeper'].map(moveId => ({ moveId, level: 1, progress: 0 }))
  useGameStore.setState({ world, saveId: 'signature', busy: false })
  renderWithRouter(<MovesScreen />)
  try {
    fireEvent.click(screen.getByRole('button', { name: /招牌绝技/ }))
    fireEvent.change(screen.getByLabelText('招牌名称'), { target: { value: '逆风飞翔' } })
    fireEvent.click(screen.getByRole('button', { name: '确定创招' }))
    expect(await screen.findByText(/使用 0 次/)).toBeTruthy()
    expect(screen.getByText(/首次成功后/)).toBeTruthy()
    expect(useGameStore.getState().world?.office!.signature!.design!.name).toBe('逆风飞翔')
  } finally {
    cleanup()
    resetUiStore()
  }
})
