import { expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { CreateCareerScreen } from '../../src/ui/screens/CreateCareerScreen'
import { renderWithRouter } from './renderScreen'

it('默认普通生涯，能看八个剧本和目标并提交选择', () => {
  const before = useGameStore.getState()
  const createCareer = vi.fn()
  useGameStore.setState({ world: null, createCareer })
  const view = renderWithRouter(<CreateCareerScreen />)
  try {
    const input = screen.getByLabelText('生涯模式') as HTMLSelectElement
    expect(input.options).toHaveLength(9)
    expect(input.value).toBe('')
    fireEvent.change(input, { target: { value: 'dance' } })
    expect(screen.getByText(/35 岁/)).toBeTruthy()
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: '下一步' }))
    expect(screen.getByText(/35 岁/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '开始挑战' }))
    expect(createCareer).toHaveBeenCalledWith(expect.objectContaining({ challenge: 'dance' }))
  } finally {
    view.unmount()
    useGameStore.setState(before)
  }
})
