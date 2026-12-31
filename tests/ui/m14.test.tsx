import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useGameStore } from '../../src/store'
import { DuelModes } from '../../src/ui/screens/matchday/DuelModes'
import { resetUiStore } from './resetStore'
import { AcademyScreen } from '../../src/ui'
import { renderWithRouter } from './renderScreen'

afterEach(cleanup)
it('试训先学瞄准，可展开力度和弧线，回放能跳过', () => {
  renderWithRouter(<AcademyScreen />)
  fireEvent.click(screen.getByRole('button', { name: /远射/ }))
  expect(screen.queryByRole('slider', { name: '力度' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /进阶操控/ }))
  for (const name of ['力度', '时机', '弧线']) {
    fireEvent.change(screen.getByRole('slider', { name }), { target: { value: '72' } })
  }
  fireEvent.keyDown(screen.getByRole('button', { name: /瞄准/ }), { key: 'Enter' })
  fireEvent.click(screen.getByRole('button', { name: '跳过回放' }))
  expect(screen.queryByRole('img', { name: /触球回放/ })).toBeNull()
})

it('回归: 触屏抬手后的合成点击不能误开下一步觉醒', () => {
  renderWithRouter(<AcademyScreen />)
  fireEvent.click(screen.getByRole('button', { name: /带球突破/ }))
  const node = screen.getByRole('button', { name: /瞄准/ })
  Object.assign(node, { setPointerCapture: () => {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) })
  fireEvent.pointerDown(node, { clientX: 24, clientY: 53 })
  fireEvent.pointerUp(node, { clientX: 24, clientY: 53 })
  expect(node).toBeInTheDocument()
  fireEvent.click(node, { clientX: 24, clientY: 53 })
  expect(screen.getByRole('button', { name: /发动觉醒/ })).toHaveAttribute('aria-pressed', 'false')
})

it('深度比赛恢复一倍速，精彩时刻跳转，快速模拟执行一次自动结算', () => {
  const skip = vi.fn()
  const saved = useGameStore.getState()
  const jump = vi.fn()
  useGameStore.setState({ jumpToNextKeyMoment: jump, livePlayback: { ...saved.livePlayback, phase: 'playing', speed: 4 } })
  try {
    renderWithRouter(<DuelModes skip={skip} acting={false}>比赛</DuelModes>)
    fireEvent.click(screen.getByRole('button', { name: '深度比赛' }))
    expect(useGameStore.getState().livePlayback.speed).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: '精彩时刻' }))
    expect(jump).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: '快速模拟' }))
    expect(skip).toHaveBeenCalledTimes(1)
  } finally {
    useGameStore.setState(saved)
    resetUiStore()
  }
})
