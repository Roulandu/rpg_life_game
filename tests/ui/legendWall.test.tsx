import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { LegendWall } from '../../src/ui/screens/profile/LegendWall'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { decorated } from '../fixtures/legendWall'

it('生涯展开入选依据，依次入墙、封号和命名', async () => {
  const world = decorated()
  world.retired = true
  useGameStore.setState({ world, saveId: 'wall', busy: false })
  renderWithRouter(<LegendWall />)
  try {
    const click = async (name: RegExp) => fireEvent.click(await screen.findByRole('button', { name }))
    await click(/俱乐部传奇墙/)
    expect(screen.getByText(/156 场/)).toBeTruthy()
    await click(/接受传奇荣誉/)
    await click(/封存.*号球衣/)
    await screen.findByText(/已封存/)
    await click(/命名看台/)
    expect(await screen.findByText(/测试球员看台/)).toBeTruthy()
  } finally {
    cleanup()
    resetUiStore()
  }
})
