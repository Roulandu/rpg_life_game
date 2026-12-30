import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { AcademyScreen } from '../../src/ui'
import { renderWithRouter } from './renderScreen'

afterEach(cleanup)
it('青训试训可键盘瞄准与触球，攻防结束后能再战或签约', () => {
  renderWithRouter(<AcademyScreen />)
  fireEvent.click(screen.getByRole('button', { name: /带球突破/ }))
  const pitch = screen.getByRole('button', { name: /瞄准/ })
  fireEvent.keyDown(pitch, { key: 'ArrowLeft' })
  fireEvent.keyDown(pitch, { key: 'Enter' })
  expect(screen.getByText(/第 2 步/)).toBeVisible()
  expect(screen.getByRole('img', { name: /触球回放/ })).toBeVisible()
  expect(screen.getByRole('link', { name: /新建生涯/ })).toHaveAttribute('href', '/create')
})
