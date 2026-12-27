import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { endSeason } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { SeasonSummaryModal } from '../../src/ui/components/SeasonSummaryModal'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { starSeason } from '../fixtures/saveV50'
import { renderWithRouter } from './renderScreen'

it('季末先见候选再揭晓前三，荣誉室可重看，观看不改引擎结果', () => {
  const world = starSeason()
  const seasonTransition = endSeason(world)
  const before = JSON.stringify(world)
  useGameStore.setState({ world, seasonTransition })
  const view = renderWithRouter(<SeasonSummaryModal />)
  const click = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
  click(/金球奖颁奖典礼/)
  expect(screen.queryByText(/金球奖得主/)).toBeNull()
  click(/揭晓第 3 名/)
  click(/揭晓第 2 名/)
  click(/揭晓金球奖得主/)
  expect(screen.getByText(/金球奖得主.*测试球员/)).toBeVisible()
  view.unmount()
  useGameStore.setState({ seasonTransition: null })
  renderWithRouter(<ProfileScreen />)
  click(/荣誉室/)
  click(/金球奖颁奖典礼/)
  click(/查看全部排名/)
  expect(screen.getByText(/金球奖得主.*测试球员/)).toBeVisible()
  expect(JSON.stringify(world)).toBe(before)
})
