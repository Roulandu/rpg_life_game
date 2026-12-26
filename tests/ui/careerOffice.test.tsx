import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { useGameStore } from '../../src/store'
import { formatMoneyShort } from '../../src/lib'
import { FinanceScreen, OfficeScreen } from '../../src/ui'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('职业中心显示夏窗、薪资与关系，球员可以主动联系家人', async () => {
  useGameStore.setState({ world: readyWorld(), saveId: 'life' })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText(/夏季转会窗/)).toBeInTheDocument()
  expect(screen.getAllByText(/周薪/).length).toBeGreaterThan(1)
  fireEvent.click(screen.getByRole('button', { name: '联系家人' }))
  expect(await screen.findByText(/与家人谈心/)).toBeInTheDocument()
})

it('回归: 资金页净资产包含车辆现值并扣除欠款', () => {
  const w = readyWorld()
  w.office!.carValue = 1000000
  w.finance.balance = 0
  w.finance.debt = 200000
  useGameStore.setState({ world: w })
  render(<MemoryRouter><FinanceScreen /></MemoryRouter>)
  expect(screen.getByText('净资产 ' + formatMoneyShort(800000))).toBeInTheDocument()
})

it('开季时显示跨国报价、国家队档案及洲际赛制', () => {
  const world = readyWorld()
  useGameStore.setState({ world, saveId: 'new' })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText(/国家队档案/)).toBeInTheDocument()
  expect(screen.getByText('洲际杯')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /跨国签约/ }).length).toBeGreaterThan(0)
})
