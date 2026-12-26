import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { careerAction, playDay } from '../../src/engine'
import { useGameStore } from '../../src/store'
import { OfficeScreen } from '../../src/ui'
import { MediaFeed, StoryPanel } from '../../src/ui/components/StoryPanel'
import { readyWorld } from '../fixtures/matchday'

it('职业中心显示三种发言、赛后质疑选项和品牌反馈', () => {
  const world = readyWorld(42)
  careerAction(world, { type: 'interview', id: 'provocative' })
  for (let day = 0; day < 7; day++) playDay(world, { autoResolve: true })
  useGameStore.setState({ world })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  for (const style of ['谦逊', '自信', '争议', '质疑战术']) {
    expect(screen.getByRole('button', { name: new RegExp(style) })).toBeVisible()
  }
  expect(screen.getByText('社交动态')).toBeVisible()
  expect(screen.getByText(/当前赞助兴趣/)).toBeVisible()
  expect(screen.getAllByText(/品牌观望/).length).toBeGreaterThan(0)
})
it('最新赛后发言只展示一次，避免采访卡和动态重复整段文字', () => {
  const world = readyWorld(42)
  for (let day = 0; day < 7; day++) playDay(world, { autoResolve: true })
  careerAction(world, { type: 'debrief', id: 'challenge' })
  useGameStore.setState({ world })
  const { container } = render(<><StoryPanel world={world} /><MediaFeed world={world} /></>)
  expect(container.textContent?.match(/公开质疑战术/g)).toHaveLength(1)
})
