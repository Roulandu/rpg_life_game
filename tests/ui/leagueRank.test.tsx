import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { DashboardScreen } from '../../src/ui/screens/DashboardScreen'
import { ScheduleScreen } from '../../src/ui/screens/ScheduleScreen'
import { useGameStore } from '../../src/store/gameStore'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { tiedResults, withOnlyLeagueResults, type LeagueResult } from '../fixtures/leagueResults'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

function baseWorld() {
  const world = generateWorld(testOptions(), TEST_NOW)
  return { world, league: world.leagues[world.clubs[world.clubId].leagueId]! }
}

function rankCell(clubId: string): string | null {
  return screen.getByTestId(`league-rank-${clubId}`).textContent
}

function renderSchedule(results: LeagueResult[]) {
  const { world, league } = baseWorld()
  useGameStore.setState({ world: withOnlyLeagueResults(world, league.id, results), hydrated: true, saves: [] })
  renderWithRouter(<ScheduleScreen />)
  fireEvent.click(screen.getByRole('button', { name: '积分榜' }))
}

function renderDashboard(results: LeagueResult[]) {
  const { world, league } = baseWorld()
  useGameStore.setState({ world: withOnlyLeagueResults(world, league.id, results), hydrated: true, saves: [] })
  renderWithRouter(<DashboardScreen />)
}

afterEach(() => {
  cleanup()
  resetUiStore()
})

describe('积分榜并列名次', () => {
  it('并列的两行显示同一个名次并带上并列标记', () => {
    const { league } = baseWorld()
    renderSchedule(tiedResults(league))

    const c0 = league.clubIds[0]!
    expect(rankCell(c0)).toBe('=1')
    expect(rankCell(league.clubIds[2]!)).toBe('=1')
    expect(screen.getByTestId(`league-rank-${c0}`).getAttribute('title')).toBe('并列第 1 名')
  })

  it('名次跳号：并列之后不出现被占用的顺号', () => {
    const { league } = baseWorld()
    renderSchedule(tiedResults(league))

    expect(rankCell(league.clubIds[1]!)).toBe('=3')
    expect(rankCell(league.clubIds[3]!)).toBe('=3')
    const shown = screen.getAllByTestId(/^league-rank-/).map((cell) => cell.textContent)
    expect(shown).not.toContain('2')
    expect(shown).not.toContain('=2')
  })

  it('没有并列时名次不带并列标记', () => {
    const { league } = baseWorld()
    const [c0, c1, c2, c3] = league.clubIds
    renderSchedule([
      [c0!, c1!, 5, 0],
      [c2!, c3!, 1, 0],
    ])

    expect(rankCell(c0!)).toBe('1')
    expect(rankCell(c2!)).toBe('2')
    expect(rankCell(c3!)).toBe('3')
    expect(rankCell(c1!)).toBe('4')
  })
})

describe('积分榜未定名次', () => {
  it('一轮未打时名次显示为破折号，当前排名也一样', () => {
    const { league } = baseWorld()
    renderSchedule([])

    for (const clubId of league.clubIds.slice(0, 5)) {
      expect(rankCell(clubId)).toBe('—')
    }
    expect(screen.getByTestId('league-user-position').textContent).toBe('第 — 名')
  })

  it('本队并列时当前排名同样标出并列', () => {
    const { world, league } = baseWorld()
    const clubId = world.clubId
    const others = league.clubIds.filter((id) => id !== clubId)
    renderSchedule([
      [clubId, others[0]!, 1, 0],
      [others[1]!, others[2]!, 1, 0],
    ])

    expect(screen.getByTestId('league-user-position').textContent).toBe('第 =1 名')
    expect(rankCell(clubId)).toBe('=1')
  })
})

describe('主页迷你榜名次', () => {
  it('行首与赛程页用同一套并列名次', () => {
    const { league } = baseWorld()
    renderDashboard(tiedResults(league))

    expect(screen.getByTestId(`mini-league-rank-${league.clubIds[0]}`).textContent).toBe('=1')
    expect(screen.getByTestId(`mini-league-rank-${league.clubIds[2]}`).textContent).toBe('=1')
    expect(screen.getByTestId('dashboard-rank').textContent).toContain('名')
    const lines = screen.getAllByTestId(/^mini-league-rank-/).map((cell) => cell.textContent)
    expect(lines).toContain('—')
  })

  it('一轮未打时不编造当前排名', () => {
    renderDashboard([])

    expect(screen.getByTestId('dashboard-rank').textContent).toBe('第 — 名')
    expect(screen.getByTestId('mini-league-summary-rank').textContent).toBe('—')
  })

  it('本队排在迷你榜五行之外时仍追加本队那一行', () => {
    const { world, league } = baseWorld()
    const clubId = world.clubId
    const others = league.clubIds.filter((id) => id !== clubId)
    renderDashboard([
      [others[0]!, clubId, 5, 0],
      [others[2]!, others[3]!, 1, 0],
      [others[4]!, others[5]!, 1, 0],
      [others[6]!, others[7]!, 1, 0],
      [others[8]!, others[9]!, 1, 0],
      [others[10]!, others[11]!, 1, 0],
      [others[12]!, others[13]!, 1, 0],
    ])

    expect(screen.getByTestId(`mini-league-rank-${clubId}`).textContent).toBe('14')
    expect(screen.getByTestId('mini-league-summary-rank').textContent).toBe('14')
  })
})
