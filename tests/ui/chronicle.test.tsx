import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { playDay } from '../../src/engine'
import { SeasonTurns } from '../../src/ui/components/SeasonTurns'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('回看赛季按实际场次展示地点与赛果', () => {
  const world = readyWorld()
  for (let i = 0; i < 35; i++) playDay(world, { autoResolve: true })
  renderWithRouter(<SeasonTurns world={world} year={world.season} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByRole('region', { name: '赛季转折' })).toHaveTextContent('第 1 周')
})
