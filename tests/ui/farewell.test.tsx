import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { Farewell } from '../../src/ui/screens/profile/Farewell'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

it('退役生涯邀请宿敌，逐回合踢完并查看终场纪念', async () => {
  const world = readyWorld()
  world.retired = true
  useGameStore.setState({ world, saveId: 'farewell', busy: false })
  renderWithRouter(<Farewell />)
  try {
    const click = async (name: RegExp) => fireEvent.click(await screen.findByRole('button', { name }))
    await click(/告别赛/)
    fireEvent.click(screen.getByRole('checkbox', { name: /宿敌/ }))
    await click(/举办我的告别赛/)
    await click(/单挑宿敌/)
    await screen.findByText(/第 55 分钟/)
    await click(/自己射门/)
    await screen.findByText(/第 89 分钟/)
    await click(/传切配合/)
    expect(await screen.findByText(/终场纪念/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /举办我的告别赛/ })).toBeNull()
  } finally {
    cleanup()
    resetUiStore()
  }
})
