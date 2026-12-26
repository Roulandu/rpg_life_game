import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { careerAction, careerOffers } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { InboxScreen, OfficeScreen } from '../../src/ui'
import { formatMoney } from '../../src/lib'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

it('收件箱能追溯加薪，职业中心显示合同主体和历史签字费', () => {
  const world = readyWorld(42)
  const first = careerOffers(world)[0]
  careerAction(world, { type: 'negotiate', id: first.id })
  const bid = careerOffers(world)[0]
  careerAction(world, { type: 'accept', id: bid.id })
  useGameStore.setState({ world })
  const inbox = renderWithRouter(<InboxScreen />)
  fireEvent.click(screen.getByText(/转会谈判/))
  expect(screen.getByText(/加薪 · 周薪/)).toHaveTextContent(formatMoney(first.wage) + ' → ' + formatMoney(bid.wage))
  expect(screen.getByRole('link', { name: '前往职业中心' })).toHaveAttribute('href', '/office')
  inbox.unmount()
  renderWithRouter(<OfficeScreen />)
  expect(screen.getByText(/合同所属/)).toHaveTextContent(world.clubs[world.clubId].nameZh)
  fireEvent.click(screen.getByText(/我的交易历史/))
  expect(screen.getByText(/实际签字费/)).toHaveTextContent(formatMoney(bid.bonus))
})