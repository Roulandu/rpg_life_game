import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { KeyMomentCard } from '../../src/ui/screens/matchday/KeyMomentCard'
import { resolveKeyMoment } from '../../src/engine/keyMoments'
import { playToKeyMoments } from '../fixtures/matchday'

it('可从普通回合切入突破，第二步显示来路和新的选择，保留跳过入口', () => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  const choose = vi.fn()
  const card = () => <KeyMomentCard active={m} onChoose={choose} onSkip={vi.fn()} acting={false} />
  const view = render(card())
  fireEvent.click(screen.getByRole('button', { name: /带球突破/ }))
  expect(choose).toHaveBeenCalledWith(m.id, 'seq:1:dribble')
  resolveKeyMoment(world, m.id, 'seq:1:dribble')
  view.rerender(card())
  expect(screen.getByText(/第 2 步/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /起脚射门/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /跳过剩余/ })).toBeEnabled()
  expect(screen.queryByRole('button', { name: /带球突破/ })).toBeNull()
})
