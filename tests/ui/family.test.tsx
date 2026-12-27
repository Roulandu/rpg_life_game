import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { MorePrimaryColumn } from '../../src/ui/screens/more/MorePrimaryColumn'
import { FinanceScreen } from '../../src/ui/screens/FinanceScreen'
import { useGameStore } from '../../src/store'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'

it('生活页可开启、相识、关闭感情线，独立保留家庭陪伴', async () => {
  const w = readyWorld()
  w.players[w.playerId].age = 20
  w.players[w.playerId].birthYear = w.season - 20
  useGameStore.setState({ world: w, saveId: 'family', busy: false })
  renderWithRouter(<FinanceScreen />)
  const click = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }))
  try {
    await click(/家庭生活/)
    await click('开启感情线')
    await click('认识同龄朋友')
    expect(await screen.findByText(/相恋第/)).toBeTruthy()
    await click('关闭感情线')
    expect(await screen.findByRole('button', { name: '开启感情线' })).toBeTruthy()
    expect(screen.queryByText(/相恋第/)).toBeNull()
    expect(useGameStore.getState().world!.office!.family!.partner).toBeDefined()
  } finally {
    cleanup()
    resetUiStore()
  }
})

it('更多菜单提供家庭入口，家庭页直接展开操作', () => {
  const w = readyWorld()
  useGameStore.setState({ world: w, busy: false })
  try {
    renderWithRouter(<MorePrimaryColumn world={w} />)
    expect(screen.getByRole('button', { name: /家庭生活/ })).toBeTruthy()
    cleanup()
    renderWithRouter(<FinanceScreen />, { initialEntries: ['/finance?family=1'] })
    expect(screen.getByRole('button', { name: '陪伴家人' })).toBeTruthy()
  } finally {
    cleanup()
    resetUiStore()
  }
})

it('退役后保留伴侣回顾，不再展示约会和婚育操作', () => {
  const w = readyWorld()
  w.retired = true
  const d = w.office!.family!
  d.romance = true
  d.partner = { id: 'partner:' + w.playerId, name: '小满', birth: 1990, weeks: 450, since: 2013, bond: 82, married: 20 }
  useGameStore.setState({ world: w, busy: false })
  try {
    renderWithRouter(<FinanceScreen />, { initialEntries: ['/finance?family=1'] })
    expect(screen.getByText(/小满.*2013/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: '安排约会' })).toBeNull()
  } finally {
    cleanup()
    resetUiStore()
  }
})
