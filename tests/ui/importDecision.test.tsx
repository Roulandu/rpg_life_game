import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { exportWorld, saveWorld } from '../../src/db'
import { TitleScreen } from '../../src/ui'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('回归: 标题页导入相同来源存档先比较两份进度，允许取消', async () => {
  await clearStore()
  const w = readyWorld()
  await saveWorld(w, 'ui')
  w.week = 8
  const view = render(<MemoryRouter><TitleScreen /></MemoryRouter>)
  const file = { text: async () => exportWorld(w, 'ui') }
  fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } })
  const dialog = await screen.findByRole('dialog', { name: '发现同一生涯的存档' })
  expect(dialog).toHaveTextContent('第 1 周')
  expect(dialog).toHaveTextContent('第 8 周')
  expect(screen.getByRole('button', { name: '另存为新生涯' })).toBeEnabled()
  expect(screen.getByRole('button', { name: '备份并覆盖' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: '取消' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
