import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import { FinanceScreen } from '../../src/ui/screens/FinanceScreen'
import {
  minHeightPx,
  loadWorld,
  tooWideTokens,
  touchTargets,
} from './layoutHarness'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

afterEach(() => {
  cleanup()
  resetUiStore()
})

describe('财务页手机契约', () => {
  it('财务页每个操作都是 44px 触控目标', () => {
    loadWorld()

    const page = renderWithRouter(<FinanceScreen />, { initialEntries: ['/finance'] })
    const targets = touchTargets(page.container)
    expect(targets.length).toBeGreaterThan(0)
    for (const target of targets) {
      expect(minHeightPx(target.className)).toBeGreaterThanOrEqual(44)
    }

    expect(targets).toHaveLength(3)
  })

  it('足球收入直接提供成长和收入选项，不弹出理财抽屉', () => {
    loadWorld()
    renderWithRouter(<FinanceScreen />)
    expect(screen.getByRole('link', { name: '安排特训' })).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('财务页手机端占满宽度、桌面收到 760px，且没有超过手机安全宽度的固定像素', () => {
    loadWorld()

    const page = renderWithRouter(<FinanceScreen />, { initialEntries: ['/finance'] })
    const root = page.container.firstElementChild as HTMLElement
    expect(root.className).toContain('page-pad')
    expect(root.className).toContain('sm:mx-auto')
    expect(root.className).toContain('sm:max-w-[760px]')
    expect(tooWideTokens(page.container)).toEqual([])
  })
})

it('收支入口均为可键盘访问的链接，未混入隐藏理财操作', () => {
  loadWorld()
  renderWithRouter(<FinanceScreen />)
  const links = screen.getAllByRole('link')
  expect(links.map(link => link.getAttribute('href'))).toEqual(['/office?focus=business', '/staff', '/game?plan=1'])
  expect(screen.queryByRole('button', { name: /购买|赎回|开仓/ })).toBeNull()
})
