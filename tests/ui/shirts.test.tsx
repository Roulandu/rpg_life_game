import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { TeamScreen } from '../../src/ui/screens/TeamScreen'
import { readyWorld } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

it('队伍页可查看持有人并选空号，注册后名单立即更新并锁定', async () => {
  const world = readyWorld()
  useGameStore.setState({ world, saveId: 'shirt:ui' })
  renderWithRouter(<TeamScreen />)
  fireEvent.click(screen.getByRole('button', { name: /球衣号码/ }))
  const list = screen.getByLabelText('选择球衣号码')
  fireEvent.change(list, { target: { value: '10' } })
  expect(screen.getByRole('button', { name: '协商交换 10 号' })).toBeVisible()
  fireEvent.change(list, { target: { value: '99' } })
  fireEvent.click(screen.getByRole('button', { name: '注册 99 号' }))
  expect(await screen.findByText('本赛季已在本队选定号码')).toBeVisible()
  expect(screen.getByText('#99')).toBeVisible()
})
