import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Toast } from '../../src/ui/components/Toast'
import { useGameStore } from '../../src/store'
import { resetUiStore } from './resetStore'

afterEach(() => { cleanup(); resetUiStore() })

it.each(['awaiting','result'] as const)('关键球 %s 的比分不被普通推进消息盖住，错误仍显示', phase => {
  const livePlayback = { ...useGameStore.getState().livePlayback, phase }
  useGameStore.setState({ livePlayback, notice: '推进 2 天', error: null })
  const view = render(<Toast />)
  expect(screen.queryByRole('status')).toBeNull()
  view.unmount()
  useGameStore.setState({ error: '存档失败' })
  render(<Toast />)
  expect(screen.getByRole('status')).toHaveTextContent('存档失败')
})
