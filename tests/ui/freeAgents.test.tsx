import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store'
import { OfficeScreen } from '../../src/ui'
import { careerOffers, careerAction } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('职业中心说明免签生效时间，签定后不再显示续约按钮', () => {
  const world = readyWorld()
  world.week = world.totalWeeks
  world.players[world.playerId].contract.endSeason = world.season
  useGameStore.setState({ world })
  const view = render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getAllByText('到期免签').length).toBeGreaterThan(0)
  const offer = careerOffers(world)[0]
  careerAction(world, { type: 'accept', id: offer.id })
  useGameStore.setState({ world: { ...world } })
  view.rerender(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText(/下赛季免签加盟/)).toHaveTextContent(world.clubs[offer.clubId].nameZh)
  expect(screen.queryByRole('button', { name: /续约两年/ })).toBeNull()
})
