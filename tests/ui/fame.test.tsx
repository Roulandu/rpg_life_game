import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { OfficeScreen } from '../../src/ui/screens/OfficeScreen'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

it('职业中心展示商业风险和到期时间，履约后显示记录并移除按钮', async () => {
  useGameStore.setState({ world: readyWorld(), saveId: 'fame', busy: false })
  renderWithRouter(<OfficeScreen />)
  try {
    fireEvent.click(screen.getByRole('button', { name: /公众形象/ }))
    fireEvent.click(screen.getByRole('button', { name: '商业巨星' }))
    expect(await screen.findByText(/商业活动.*第 2 周/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /出席商业活动/ }))
    expect(await screen.findByText(/已出席 1 次/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /出席商业活动/ })).toBeNull()
  } finally {
    cleanup()
    resetUiStore()
  }
})
