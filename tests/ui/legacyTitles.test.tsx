import { afterEach, expect, it } from 'vitest'
import { cleanup, screen, within } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { TimelineScreen } from '../../src/ui/screens/TimelineScreen'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { readyWorld } from '../fixtures/matchday'

afterEach(() => {
  cleanup()
  resetUiStore()
})

it('退役后时间线和生涯页都给出有依据的称号，无称号时也能看到总结', () => {
  const w = readyWorld()
  w.retired = true
  useGameStore.setState({ world: w, hydrated: true })
  renderWithRouter(<TimelineScreen />)
  expect(screen.getByText(/尚未获得传奇称号/)).toBeTruthy()
  cleanup()
  w.seasonSummaries.push({ season: w.season++, leaguePosition: 3, appearances: 24, goals: 7, assists: 1,
    tier: 1, clubId: w.clubId, clubName: '家乡队', awards: ['世界大赛冠军'], averageRating: 7 })
  for (const Page of [TimelineScreen, ProfileScreen]) {
    renderWithRouter(<Page />)
    const panel = within(screen.getByRole('region', { name: '传奇结局' }))
    expect(panel.getByText('国家英雄')).toBeTruthy()
    expect(panel.getByText(/2026.*世界大赛冠军/)).toBeTruthy()
    cleanup()
  }
})

it('时间线跳过损坏摘要，不重复显示同一赛季，也不把退役显示为新秀赛季', () => {
  const w = readyWorld()
  w.retired = true
  w.seasonSummaries = [null as never]
  useGameStore.setState({ world: w, hydrated: true })
  renderWithRouter(<TimelineScreen />)
  expect(screen.getByText('暂无可核验的赛季记录')).toBeTruthy()
  expect(screen.queryByText('第一个赛季还在进行中')).toBeNull()
})
