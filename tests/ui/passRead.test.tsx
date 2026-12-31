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
it('回归: 传球按下锁住当帧，显示锁定侧，取消不提交',()=>{
  const m:KeyMoment={...academyTrial(1,'vision',false),kind:'throughBall',id:'km:read:carry:lanes:craft:1',sequence:[]}
  const submit=vi.fn()
  render(<DuelPitch moment={m} option={{...m.options[0],id:'seq:1:link'}} awake={false} submit={submit}/>)
  const left=screen.getByRole('button',{name:'送向左路'})
  fireEvent.pointerDown(left)
  expect(screen.getByText(/已锁定防线.*左路/)).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
  fireEvent.pointerCancel(left)
  expect(screen.queryByText(/已锁定防线/)).toBeNull()
  expect(submit).not.toHaveBeenCalled()
})
