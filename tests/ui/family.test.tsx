import { afterEach, expect, it } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { MoreScreen } from '../../src/ui'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

afterEach(() => { cleanup(); resetUiStore() })

function show(world = readyWorld()) {
  useGameStore.setState({ world, saveId: 'career' })
  renderWithRouter(<MoreScreen />)
}

function absentSection(label: string) {
  show()
  expect(screen.queryByText(new RegExp(label))).toBeNull()
  expect(screen.getByText('球员档案')).toBeVisible()
}

it('个人页不安排家庭生活', () => absentSection('家庭生活'))
it('个人页不安排恋爱', () => absentSection('恋爱'))
it('个人页不安排探亲', () => absentSection('探亲'))
