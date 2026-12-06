import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { WorldState } from '../../src/domain'
import { maxInvestable } from '../../src/domain/growth'
import { ProfileGrowth } from '../../src/ui/screens/profile/ProfileGrowth'
import { useGameStore } from '../../src/store/gameStore'
import { freshWorld, tune, userOf } from '../fixtures/growth'
import { resetUiStore } from './resetStore'

beforeEach(() => resetUiStore())
afterEach(() => {
  cleanup()
  resetUiStore()
})

function renderGrowth(world: WorldState) {
  useGameStore.setState({ world, saveId: 'save:test', hydrated: true, saves: [] })
  return render(<ProfileGrowth world={world} user={userOf(world)} />)
}

function rowButton(label: string): HTMLButtonElement {
  const button = screen.getByText(label).closest('li')?.querySelector('button')
  if (!button) throw new Error(`找不到 ${label} 的投资按钮`)
  return button as HTMLButtonElement
}

function rowLine(label: string): string {
  const li = screen.getByText(label).closest('li')
  if (!li) throw new Error(`找不到 ${label} 的属性行`)
  return li.textContent ?? ''
}

function storedUser(): ReturnType<typeof userOf> {
  const world = useGameStore.getState().world
  if (!world) throw new Error('世界未写入')
  return userOf(world)
}

describe('档案页成长投资', () => {
  it('经验够时点 +1 真的把经验换成属性', async () => {
    const world = freshWorld()
    tune(world, { exp: 20 })
    renderGrowth(world)

    fireEvent.click(rowButton('传球'))

    await waitFor(() => expect(storedUser().exp).toBe(14))
    const user = storedUser()
    expect(user.attributes.passing).toBe(31)
    expect(user.attrInvestment.passing).toBe(1)
    expect(useGameStore.getState().notice).toBe('传球 +1（花 6 经验，剩 14）')
  })

  it('买不起的那一项写明价格而不是灰着不说', () => {
    const world = freshWorld()
    tune(world, { exp: 3 })
    renderGrowth(world)

    expect(rowButton('传球').disabled).toBe(true)
    expect(rowButton('传球').textContent).toContain('要 6 经验')
  })

  it('潜力见底时不再劝玩家攒经验，而是说明已到潜力', () => {
    const world = freshWorld()
    const user = tune(world, { exp: 900 })
    user.potential = user.attributes.passing
    renderGrowth(world)

    expect(rowButton('传球').disabled).toBe(true)
    expect(rowButton('传球').textContent).toContain('已到潜力')
  })

  it('停在开球的那天整排按钮锁住并给出理由', () => {
    const world = freshWorld()
    tune(world, { exp: 60 })
    world.pendingDayPlan = { ...world.weekPlan, fixtureId: 'fixture:test' }
    world.lastMatch = null
    renderGrowth(world)

    expect(rowButton('传球').disabled).toBe(true)
    expect(rowButton('传球').textContent).toContain('6 经验')
    expect(screen.getByText('比赛进行中不能改属性，先踢完今天。')).toBeInTheDocument()
  })

  it('中场看不到门将属性，门将看得到', () => {
    const outfield = freshWorld()
    tune(outfield)
    renderGrowth(outfield)
    expect(screen.queryByText('门将')).toBe(null)
    cleanup()

    const keeperWorld = freshWorld()
    userOf(keeperWorld).position = 'GK'
    tune(keeperWorld)
    renderGrowth(keeperWorld)

    expect(rowButton('门将')).toBeTruthy()
  })
})

describe('成长投资的两条上限提示', () => {
  it('单项投满点数上限时把点数与档位都摆出来', () => {
    const world = freshWorld()
    const user = tune(world, { exp: 900, lifetimeExp: 0 })
    user.attrInvestment.passing = 40
    renderGrowth(world)

    expect(rowButton('传球').disabled).toBe(true)
    expect(rowButton('传球').textContent).toContain('已练满 40 点')
  })

  it('回归: 起始属性高于点数上限的行照样投得动，不再显示成练到上限', () => {
    const world = freshWorld()
    const user = tune(world, { exp: 900, lifetimeExp: 20 })
    user.attributes.passing = 64.8
    renderGrowth(world)

    expect(rowButton('传球').disabled).toBe(false)
    expect(rowButton('传球').textContent).toContain('6 经验')
    expect(rowButton('传球').textContent).not.toContain('已练满')
  })

  it('属性值顶到绝对天花板时说明是天花板而不是点数上限', () => {
    const world = freshWorld()
    const user = tune(world, { exp: 900, lifetimeExp: 4000 })
    user.attributes.passing = 96
    renderGrowth(world)

    expect(rowButton('传球').disabled).toBe(true)
    expect(rowButton('传球').textContent).toContain('已到属性天花板 96')
  })
})

describe('成长投资的剩余可投次数读数', () => {
  it('各闸门未触顶时，行内直接显示还能投几次（与 maxInvestable 同源）', () => {
    const world = freshWorld()
    const user = tune(world, { exp: 20 })
    renderGrowth(world)

    const remaining = maxInvestable(user, 'passing')
    expect(remaining).toBeGreaterThan(0)
    expect(rowLine('传球')).toContain(`还能投 ${remaining} 点`)
  })

  it('受经验支配时，剩余次数只数当前买得起的点数', () => {
    const world = freshWorld()
    tune(world, { exp: 20 })
    renderGrowth(world)

    // 第 1 点 6、第 2 点 8（累计 14 ≤ 20），第 3 点 10（累计 24 > 20）→ 只投得动 2 点
    expect(rowLine('传球')).toContain('还能投 2 点')
    expect(rowLine('传球')).not.toContain('还能投 3 点')
  })

  it('一点都投不动时不再虚报次数，只保留原因', () => {
    const world = freshWorld()
    tune(world, { exp: 3 })
    renderGrowth(world)

    expect(rowLine('传球')).not.toContain('还能投')
    expect(rowButton('传球').textContent).toContain('要 6 经验')
  })

  it('投满点数档位时不显示「还能投 0 点」这种误导读数', () => {
    const world = freshWorld()
    const user = tune(world, { exp: 900, lifetimeExp: 0 })
    user.attrInvestment.passing = 40
    renderGrowth(world)

    expect(rowLine('传球')).not.toContain('还能投 0')
    expect(rowButton('传球').textContent).toContain('已练满 40 点')
  })
})
