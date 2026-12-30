import { expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { showFootballScreen } from './footballScreens'

function checkDestination(name: string, href: string) {
  showFootballScreen('finance')
  expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
}

it('收入页可直达个人团队', () => checkDestination('个人团队', '/staff'))
it('收入页可直达查看代言', () => checkDestination('查看代言', '/office?focus=business'))
it('收入页可直达安排特训', () => checkDestination('安排特训', '/game?plan=1'))

function absentControl(name: string) {
  showFootballScreen('finance')
  expect(screen.queryByRole('button', { name })).toBeNull()
}

it('不再提供把钱投出去操作', () => absentControl('把钱投出去'))
it('不再提供赎回操作', () => absentControl('赎回'))
it('不再提供开仓操作', () => absentControl('开仓'))
it('不再提供购买跑车操作', () => absentControl('购买跑车'))
