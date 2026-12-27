import { expect, it } from 'vitest'
import { cleanup, screen, fireEvent } from '@testing-library/react'
import { Heritage } from '../../src/ui/screens/profile/Heritage'
import { saveWorld } from '../../src/db'
import { useGameStore } from '../../src/store'
import { renderWithRouter } from './renderScreen'
import { resetUiStore } from './resetStore'
import { parent } from '../fixtures/saveV60'

it('退役后选择青训学校，以独立档开启新生涯并看到前代纪录', async () => {
  const world = parent()
  await saveWorld(world, 'parent')
  useGameStore.setState({ world, saveId: 'parent', busy: false })
  renderWithRouter(<Heritage />)
  try {
    fireEvent.change(screen.getByLabelText('新球员姓名'), { target: { value: '远星' } })
    fireEvent.change(screen.getByLabelText('出身'), { target: { value: 'school' } })
    fireEvent.click(screen.getByRole('button', { name: '创建独立传承存档' }))
    expect(await screen.findByText(/第 1 代 · 测试球员/)).toBeTruthy()
    expect(useGameStore.getState().world!.office!.heritage!.origin).toBe('school')
    expect(screen.queryByLabelText('新球员姓名')).toBeNull()
  } finally {
    cleanup()
    resetUiStore()
  }
})
