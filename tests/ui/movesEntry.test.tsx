import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { useGameStore } from '../../src/store/gameStore'
import { movesWorld } from './movesView'
import { resetUiStore } from './resetStore'

afterEach(() => {
  cleanup()
  resetUiStore()
})

describe('绝技入口', () => {
  it('成长页给出绝技入口', () => {
    const world = movesWorld()
    useGameStore.setState({ world, hydrated: true, saves: [] })
    render(
      <MemoryRouter initialEntries={['/more']}>
        <ProfileScreen />
      </MemoryRouter>,
    )

    expect(screen.getByText('绝技修炼')).toBeInTheDocument()
  })
})
