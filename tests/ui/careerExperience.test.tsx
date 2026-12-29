import { dayAdvice } from '../../src/ui/screens/dashboard/AdvanceAction'
import { nextFocus } from '../../src/ui/screens/matchday/MatchReview'
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { BottomNav, CreateCareerScreen, DashboardScreen, MoreScreen, ProfileScreen, TeamScreen, TitleScreen } from '../../src/ui'
import { useGameStore } from '../../src/store'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { worldWithKeyMoments } from './matchdayWorld'

afterEach(() => { cleanup(); resetUiStore() })

function load(world = generateWorld(testOptions(), TEST_NOW)) {
  useGameStore.setState({ world, hydrated: true, saves: [] })
  return world
}

it('场景素材离线可用', () => {
  for (const name of ['tunnel', 'training']) expect(existsSync('public/' + name + '.png')).toBe(true)
})

it('主导航按行动分区，全局可达消息', () => {
  load()
  renderWithRouter(<BottomNav />)
  const nav = screen.getByRole('navigation')
  expect(within(nav).getAllByRole('link').map(a => a.textContent)).toEqual(['今天', '赛程', '成长', '世界', '更多'])
  expect(screen.getByRole('link', { name: '消息中心' })).toHaveAttribute('href', '/inbox')
})

it('分步建角可回退且保留草稿', () => {
  renderWithRouter(<CreateCareerScreen />)
  fireEvent.change(screen.getByLabelText('姓名'), { target: { value: '小林' } })
  expect(screen.queryByRole('button', { name: '签下第一份合同' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '下一步' }))
  expect(screen.getByRole('button', { name: '门将' })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '上一步' }))
  expect(screen.getByLabelText('姓名')).toHaveValue('小林')
})

it('首日教练推荐排训练，仍可按天推进', () => {
  load()
  renderWithRouter(<DashboardScreen />)
  const panel = screen.getByRole('region', { name: '教练建议' })
  expect(panel.querySelector('.btn-primary')).toHaveTextContent('安排本周训练')
  expect(within(panel).getByText('推进一天')).toBeEnabled()
  fireEvent.click(within(panel).getByText('安排本周训练'))
  const footer = screen.getByText('只保存本周安排').closest('footer')
  expect(footer).toHaveClass('sticky', 'bottom-0')
  expect(screen.getByText(/训练取舍/)).toHaveTextContent('锐度')
  fireEvent.click(screen.getByRole('button', { name: /恢复调整/ }))
  expect(screen.getByText(/训练取舍/)).toHaveTextContent('减少锐度')
})

it('未完成的比赛优先于普通推进', () => {
  load(worldWithKeyMoments())
  renderWithRouter(<DashboardScreen />)
  expect(screen.getByRole('region', { name: '教练建议' }).querySelector('.btn-primary')).toHaveTextContent('继续比赛日')
})

it('成长区可直达绝技和周训练', () => {
  load()
  renderWithRouter(<ProfileScreen />)
  expect(screen.getByRole('link', { name: '绝技修炼' })).toHaveAttribute('href', '/moves')
  expect(screen.getByRole('link', { name: '周训练' })).toHaveAttribute('href', '/game?plan=1')
})

it('球队可直达转会、人物和国家队', () => {
  load()
  renderWithRouter(<TeamScreen />)
  for (const name of ['合同转会', '人物关系', '国家队']) expect(screen.getByRole('link', { name })).toBeVisible()
})

it('更多区分场外生活、档案与设置', () => {
  load()
  renderWithRouter(<MoreScreen />)
  for (const label of ['场外生活', '档案与设置']) expect(screen.getByText(label)).toBeVisible()
  expect(screen.getByRole('link', { name: '荣誉室' })).toHaveAttribute('href', '/profile?museum')
})

it('消息、康复、当日开球与普通推进使用同一套优先级', () => {
  const world = load()
  const user = world.players[world.playerId]
  const ask = (daysToMatch: number | null, eventCount = 0) => dayAdvice({ world, daysToMatch, eventCount }).action
  user.injury = { kind: '肌肉拉伤', daysLeft: 4, severity: 1 }
  expect(ask(0, 1)).toBe('events')
  expect(ask(0)).toBe('plan')
  user.injury = null
  expect(ask(0)).toBe('play')
  world.updatedAt = '2026-12-01T10:00:00Z'
  expect(ask(null)).toBe('fast')
})

it('战报按真实出场和当前伤情给出下一步', () => {
  const world = worldWithKeyMoments()
  const match = world.lastMatch!
  expect(nextFocus(world, { ...match, userPlayed: false })).toContain('没有出场')
  expect(nextFocus(world, { ...match, userPlayed: true, userStarted: false })).toContain('替补')
  expect(nextFocus(world, { ...match, userPlayed: true, userStarted: true })).toContain('首发')
  world.players[world.playerId].injury = { kind: '肌肉拉伤', daysLeft: 3, severity: 1 }
  expect(nextFocus(world, match)).toContain('伤停 3 天')
})

it('无存档时标题首图使用整行，有存档时给列表留出右栏', async () => {
  const { summarizeWorld } = await import('../../src/db/repository')
  const w = load()
  renderWithRouter(<TitleScreen />)
  expect(screen.getByTestId('title-grid').className).toContain('lg:grid-cols-1')
  cleanup()
  useGameStore.setState({ saves: [summarizeWorld(w, 'save:s')] })
  renderWithRouter(<TitleScreen />)
  expect(screen.getByTestId('title-grid').className).toContain('_380px')
})
