import { expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { importWorld, exportWorld } from '../../src/db'
import { ProfileScreen } from '../../src/ui/screens/ProfileScreen'
import { useGameStore } from '../../src/store'
import { saveV47 } from '../fixtures/saveV47'
import { renderWithRouter } from './renderScreen'

it('档案打开荣誉室，筛选奖牌、重温荣耀，播放暂停并切换纪录片章节', async () => {
  const world = importWorld(exportWorld(saveV47()))
  useGameStore.setState({ world, saveId: 'museum:ui' })
  renderWithRouter(<ProfileScreen />)
  const click = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
  click(/荣誉室/)
  click(/^奖牌/)
  click(/重温.*联赛金靴/)
  expect(await screen.findByText(/本季已重温.*联赛金靴/)).toBeVisible()
  click(/播放生涯纪录片/)
  click(/^暂停播放$/)
  click(/^下一章$/)
  expect(screen.getByText(/第 2 章/)).toBeVisible()
  click(/^上一章$/)
  expect(screen.getByText(/第 1 章/)).toBeVisible()
})
