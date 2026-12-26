import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { UpdateNotice } from '../../src/app/UpdateNotice'
import { useGameStore } from '../../src/store'
import { readyWorld } from '../fixtures/matchday'

afterEach(cleanup)

it('回归: 更新前保存，失败不刷新，重试成功才更新', async () => {
  const install = vi.fn().mockResolvedValue(undefined)
  const saveNow = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  useGameStore.setState({ world: readyWorld(), saveNow, busy: false })
  render(<UpdateNotice install={install} />)
  const button = screen.getByRole('button', { name: '保存并更新' })
  fireEvent.click(button)
  await screen.findByText(/保存失败/)
  expect(install).not.toHaveBeenCalled()
  fireEvent.click(button)
  await waitFor(() => expect(install).toHaveBeenCalledTimes(1))
})

it('稍后更新不会写入或刷新生涯', () => {
  const install = vi.fn()
  render(<UpdateNotice install={install} />)
  fireEvent.click(screen.getByRole('button', { name: '稍后' }))
  expect(install).not.toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: '保存并更新' })).toBeNull()
})
