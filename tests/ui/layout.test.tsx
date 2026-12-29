import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { GameLayout } from '../../src/app/GameLayout'
import { useGameStore } from '../../src/store/gameStore'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { resetUiStore } from './resetStore'

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/game']}>
      <Routes>
        <Route element={<GameLayout />}>
          <Route path="/game" element={<p>仪表盘内容</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  resetUiStore()
})

describe('responsive shell', () => {
  it('renders a single navigation inside a semantic main', () => {
    useGameStore.setState({ world: generateWorld(testOptions(), TEST_NOW), hydrated: true, saves: [] })
    const { container } = renderLayout()

    expect(screen.getByText('仪表盘内容')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getAllByRole('navigation', { name: '主导航' })).toHaveLength(1)
    expect(container.querySelector('.game-shell')).not.toBeNull()
  })

  it('declares desktop sidebar contracts on the shell and nav', () => {
    useGameStore.setState({ world: generateWorld(testOptions(), TEST_NOW), hydrated: true, saves: [] })
    renderLayout()

    const shell = document.querySelector('.app-shell') as HTMLElement
    const nav = screen.getByRole('navigation', { name: '主导航' })
    const navItems = nav.firstElementChild as HTMLElement

    expect(shell.className).toContain('game-shell')
    expect(shell.className).toContain('lg:pb-0')
    expect(nav.className).toContain('lg:w-[var(--sidenav-w)]')
    expect(nav.className).toContain('lg:translate-x-0')
    expect(navItems.className).toContain('lg:flex-col')
  })
})

it('赛季结算蒙层隔离底层新闻与金球得主，不能经键盘进入导航', () => {
  const world = generateWorld(testOptions(), TEST_NOW)
  const summary = { season: 2026, clubId: world.clubId, clubName: '伯明翰联', tier: 2, leaguePosition: 1,
    appearances: 35, goals: 26, assists: 33, averageRating: 8.1, awards: ['金球奖'] }
  useGameStore.setState({ world, seasonTransition: {
    season: 2026, newSeason: 2027, summary, champion: true, promoted: true, relegated: false,
    retired: false, retirementReason: null, awards: summary.awards,
  } })
  renderLayout()
  expect(screen.getByRole('dialog')).toBeVisible()
  expect(screen.getByText('仪表盘内容').closest('main')).toHaveAttribute('inert')
  expect(screen.queryByRole('navigation')).toBeNull()
})
