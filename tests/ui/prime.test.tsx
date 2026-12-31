import { expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { PrimePanel } from '../../src/ui/screens/profile/PrimePanel'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('世界级路线解释目标且不能提前领', () => {
  renderWithRouter(<PrimePanel world={readyWorld()} />)
  for (const name of [/豪门核心/, /一人一城/, /国家队领袖/, /晚年转型/]) {
    expect(screen.getByRole('button', { name })).toBeDisabled()
  }
})
