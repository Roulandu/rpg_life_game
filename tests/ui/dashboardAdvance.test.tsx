import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { TodaySection } from '../../src/ui/screens/dashboard/TodaySection'
import { DashboardScreen } from '../../src/ui/screens/DashboardScreen'
import { nextFixtureOf } from '../../src/ui/gameHelpers'
import { fixtureDayOf } from '../../src/domain'
import { useGameStore } from '../../src/store/gameStore'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => {
  cleanup()
  resetUiStore()
})

function renderFreshDashboard() {
  const world = generateWorld(testOptions(), TEST_NOW)
  useGameStore.setState({ world, hydrated: true, saves: [] })
  return renderWithRouter(<DashboardScreen />)
}

describe('主页逐日推进', () => {
  it('推进区只保留一个区块标记并给出两个推进按钮', () => {
    renderFreshDashboard()

    expect(document.querySelectorAll('[data-dashboard-block="advance"]')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /推进到下一件事/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /推进一天/ })).toBeInTheDocument()
  })

  it('回归: 预告球队的比赛日期，不承诺个人上场', () => {
    renderFreshDashboard()

    expect(screen.getByText(/距比赛 \d+ 天/)).toBeInTheDocument()
    expect(screen.queryByText(/距上场/)).toBeNull()
  })

  it('回归: 比赛当天明确显示今日比赛', () => {
    const world = generateWorld(testOptions(), TEST_NOW)
    const next = nextFixtureOf(world, world.clubId)!
    world.week = next.week
    world.day = fixtureDayOf(next)
    useGameStore.setState({ world, hydrated: true, saves: [] })
    renderWithRouter(<DashboardScreen />)

    const advice = screen.getByRole('region', { name: '教练建议' })
    expect(within(advice).getByText('今日比赛')).toBeVisible()
    expect(screen.queryByText(/距上场|距比赛 0 天/)).toBeNull()
  })

  it('安排本周仍然打开周计划弹窗', () => {
    renderFreshDashboard()

    fireEvent.click(screen.getByRole('button', { name: /安排本周/ }))

    expect(screen.getByText('训练重点')).toBeInTheDocument()
  })
})

it('写入时显示保存进度，避免把未落盘的日期作为刷新依据', () => {
  const world = generateWorld(testOptions(), TEST_NOW)
  world.day = 2
  renderWithRouter(<TodaySection world={world} events={[]} busy />)
  expect(screen.getByText('正在推进并保存…')).toBeVisible()
  expect(screen.queryByText(/第 1 周 · 周二/)).toBeNull()
})
