import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { academyTrial, type KeyMoment } from '../../src/domain'
import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'
import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'

afterEach(cleanup)
it('传球可以直接点两侧接应，回放保留防守路线与另一条空当', () => {
  const m: KeyMoment = { ...academyTrial(2,'vision',false), kind:'throughBall', id:'km:read:lanes:4', sequence:[] }
  const submit = vi.fn()
  const option = { ...m.options[0], id:'seq:1:split' }
  const v = render(<DuelPitch moment={m} option={option} awake={false} submit={submit} />)
  expect(screen.getByLabelText('观察封堵与接应')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'送向左路'}))
  expect(submit).toHaveBeenCalledWith(expect.stringMatching(/^seq:1:split@24,42,58,/))
  v.unmount()
  m.sequence = [submit.mock.calls[0][0]]
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('传球复盘 · 封堵与空当')).toBeVisible()
  expect(screen.getByText(/封住.*空当/)).toBeVisible()
})