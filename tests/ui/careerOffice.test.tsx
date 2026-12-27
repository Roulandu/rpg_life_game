import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { careerOffers, useGameStore } from '../../src/store'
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

it('职业中心解释国内位置竞争、海外估计与单笔预算', () => {
  useGameStore.setState({ world: readyWorld(42), saveId: 'offers' })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getAllByText(/同位置.*人.*最高能力/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/海外球探估计/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/赛季薪酬上限/).length).toBeGreaterThan(0)
})

it('球队无法负担下一轮时解释上限且保留原报价', () => {
  const world = readyWorld(42)
  const offer = careerOffers(world)[0]
  world.clubs[offer.clubId].wageBudget = offer.wage * world.totalWeeks + offer.bonus
  useGameStore.setState({ world, saveId: 'limit' })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText('预算不足以继续加薪')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: '接受报价' })[0]).toBeEnabled()
})

it('本轮报价与关窗分开倒计时，截止日仍可接受', () => {
  const world = readyWorld(42)
  world.week = 2
  world.day = 7
  useGameStore.setState({ world, saveId: 'deadline' })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getByText(/夏季转会窗.*距关闭 14 天/)).toBeInTheDocument()
  expect(screen.getAllByText(/本轮报价今日截止/).length).toBeGreaterThan(3)
  expect(screen.getAllByRole('button', { name: '接受报价' })[0]).toBeEnabled()
})

it('国内和海外均可查看履约条款并发起议价', () => {
  useGameStore.setState({ world: readyWorld(42), saveId: 'clauses' })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getAllByText(/联赛出场奖.*解约金/).length).toBeGreaterThan(2)
  expect(screen.getAllByRole('button', { name: '协商海外周薪' })).toHaveLength(2)
})

it('签约前展示承诺，签约后显示可出场联赛与分钟进度', async () => {
  useGameStore.setState({ world: readyWorld(42), saveId: 'promise', busy: false })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getAllByText(/6 场可出战联赛.*270 分钟/).length).toBeGreaterThan(0)
  fireEvent.click(screen.getAllByRole('button', { name: '接受报价' })[0])
  expect(await screen.findByText(/出场承诺.*0\/6 场.*0\/270 分钟/)).toBeInTheDocument()
})

it('协商后经纪人提示真实的二轮风险和签字费净额', async () => {
  useGameStore.setState({ world: readyWorld(42), saveId: 'advisor', busy: false })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  expect(screen.getAllByText(/经纪人建议/).length).toBeGreaterThan(3)
  expect(screen.getAllByText(/佣金.*\.\d{2}.*签字费实收.*\.\d{2}/).length).toBeGreaterThan(2)
  fireEvent.click(screen.getAllByRole('button', { name: '协商周薪' })[0])
  expect(await screen.findByText(/再谈撤回风险 [0-9]+%/)).toBeInTheDocument()
})

it('海外租借显示分摊与母队，窗口内可提前回归', async () => {
  const world = readyWorld(42)
  useGameStore.setState({ world, saveId: 'loan', busy: false })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  fireEvent.click(screen.getAllByRole('button', { name: /跨国租借/ })[0])
  expect(await screen.findByText(/母队承担 40%.*租入队承担 60%/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '提前回归' })).toBeEnabled()
})

it('职业中心写入期间呈现保存状态并禁用谈心', () => {
  useGameStore.setState({ world: readyWorld(), busy: true })
  render(<MemoryRouter><OfficeScreen /></MemoryRouter>)
  try {
    expect(screen.getByText('正在保存职业进度…')).toBeVisible()
    expect(screen.getByRole('button', { name: '联系家人' })).toBeDisabled()
  } finally {
    useGameStore.setState({ busy: false })
  }
})
