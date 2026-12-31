import { expect, it, vi, afterEach } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { academyTrial, sequenceView, type KeyMoment } from '../../src/domain'
import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'
import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'
import { ReadPlay } from '../../src/ui/screens/matchday/ReadPlay'
import { KeyMomentCard } from '../../src/ui/screens/matchday/KeyMomentCard'
afterEach(cleanup)

it('单刀拉开空间后选择横传，接应与回追进入镜头，被截时仍能看到他们', () => {
  const m: KeyMoment = { ...academyTrial(2, 'burst', false), kind: 'oneOnOne' }
  const option = { ...m.options[0], id: 'seq:2:square', assistOnSuccess: true }
  render(<DuelPitch moment={m} option={option} awake={false} submit={vi.fn()} />)
  expect(screen.getByLabelText('横传接应与回追防守')).toBeVisible()
  expect(screen.getByLabelText('横传接应与回追防守').querySelectorAll('text').length).toBeGreaterThanOrEqual(4)
  cleanup()
  m.sequence = ['seq:1:combine', 'seq:2:square@24,42,58,55,50']
  m.roll = 0
  render(<DuelReplay moment={m} />)
  expect(screen.getByLabelText('横传接应与回追防守')).toBeVisible()
})

it('门将击出传中球使用双拳并回放解围球路', () => {
  const m: KeyMoment = { ...academyTrial(2, 'shield', true), kind: 'save', id: 'km:defense:cross:1' }
  m.duel!.field!.role = 'GK'
  m.options = [{ ...m.options[0], id: 'punch', labelZh: '双拳击出', goalOnSuccess: false }]
  delete m.sequence
  const fn = vi.fn()
  render(<KeyMomentCard active={m} acting={false} onChoose={fn} onSkip={vi.fn()}/>)
  const option = { ...m.options[0], id: 'kick:1:block' }
  render(<DuelPitch moment={m} awake={false} option={option} submit={fn}/>)
  fireEvent.click(screen.getByRole('button',{name:'左移'}))
  fireEvent.click(screen.getByRole('button',{name:'起跳击出'}))
  expect(fn).toHaveBeenCalled()
  m.outcome = { optionId:'punch@30,57,65,54,50', success:true, goal:false, assist:false, textZh:'双拳击出',
    ratingDelta:.5, moraleDelta:1, coachDelta:.3 }
  render(<DuelReplay moment={m}/>)
  expect(screen.getByRole('img',{name:/双拳击出.*解围轨迹/})).toBeVisible()
  expect(screen.queryByText(/扑向左侧/)).toBeNull()
})

it.each(['attack','defend'])('争顶标注球门方向且绝不使用滑铲 %s', end => {
  const m: KeyMoment = { ...academyTrial(2, 'shield', true), kind:'headerDuel', id:'km:air:' + end + ':1' }
  m.duel!.field!.role = 'DEF'
  m.sequence = []
  render(<ReadPlay moment={m}/>)
  expect(screen.getByText(end === 'attack' ? /对方球门/ : /本方球门/)).toBeVisible()
  const view = sequenceView(m)!
  expect(view.options.map(o=>o.labelZh).join('')).not.toMatch(/滑铲|抢先断球/)
})
