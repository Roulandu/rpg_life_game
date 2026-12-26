import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { careerAction } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { SponsorCard } from '../../src/ui/components/SponsorCard'
import { readyWorld } from '../fixtures/matchday'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

it('商业卡按体能开放见面会，末期履约后可确认续签', async () => {
  const w = readyWorld(42)
  w.week = 35
  careerAction(w, { type: 'sponsor' })
  w.players[w.playerId].fitness = 12
  useGameStore.setState({ world: w, saveId: 'sponsor' })
  function View() {
    const world = useGameStore(s => s.world)!
    return <SponsorCard world={world} />
  }
  render(<View />)
  expect(screen.getByRole('button', { name: '参加拍摄' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: '品牌见面会' }))
  fireEvent.click(await screen.findByRole('button', { name: /续签代言/ }))
  expect(await screen.findByText(/已续签至 2027 赛季/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /续签代言/ })).toBeNull()
})