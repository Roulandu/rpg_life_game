import { expect, it } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { TeamScreen } from '../../src/ui/screens/TeamScreen'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

it('队伍页选择后腰、读取适应进度、取消学习，原有位置不变', async () => {
  const w = readyWorld(42)
  useGameStore.setState({ world: w, saveId: 'position', busy: false })
  renderWithRouter(<TeamScreen />)
  try {
    fireEvent.click(screen.getByRole('button', { name: /位置转型/ }))
    fireEvent.change(screen.getByLabelText('学习位置'), { target: { value: 'DM' } })
    fireEvent.click(screen.getByRole('button', { name: '开始适应训练' }))
    expect(await screen.findByText(/后腰 · 适应 0\/8/)).toBeTruthy()
    expect(screen.getByRole('button', { name: '申请联赛试踢' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '取消学习' }))
    expect(await screen.findByLabelText('学习位置')).toBeTruthy()
    expect(useGameStore.getState().world!.players[w.playerId].position).toBe('CM')
  } finally {
    cleanup()
    resetUiStore()
  }
})
