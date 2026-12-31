import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { academyTrial, type KeyMoment } from '../../src/domain'
import { Athlete } from '../../src/ui/screens/matchday/DuelPlayers'
import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'
import { ReadPlay } from '../../src/ui/screens/matchday/ReadPlay'
import { RecordedTouch } from '../../src/ui/screens/matchday/DuelReplay'
afterEach(cleanup)

it('球员采用正反面，深色主队背号有描边，出脚时小腿与躯干分开运动', () => {
  const p = { x:244,y:265,shirt:24,angle:0,stride:0,kick:0,rival:false,color:'#041530' }
  const view = render(<svg><Athlete pose={p}/></svg>)
  const back = screen.getByLabelText('本方 24 号 · 背面')
  expect(back.querySelector('text')).toHaveAttribute('paint-order','stroke')
  const shin = back.querySelector('[data-limb="shin-right"]')!.getAttribute('transform')
  view.rerender(<svg><Athlete pose={{...p,kick:.85}}/><Athlete pose={{...p,rival:true,shirt:9}}/></svg>)
  expect(back.querySelector('[data-limb="shin-right"]')!.getAttribute('transform')).not.toBe(shin)
  expect(screen.getByLabelText('对方 9 号 · 正面')).toBeVisible()
})

it('门将发动反击看见接球人和回追者，出球轨迹不再指向射手', () => {
  const m: KeyMoment = { ...academyTrial(2,'shield',true), kind:'save' }
  m.duel!.field!.role = 'GK'
  const option = { ...m.options[0], id:'seq:2:launch' }
  const view = render(<DuelPitch moment={m} option={option} awake={false} submit={vi.fn()} />)
  expect(screen.getByLabelText('反击接应与盯防')).toBeVisible()
  expect(screen.queryByLabelText('对方 9 号 · 正面')).toBeNull()
  view.unmount()
  render(<RecordedTouch keeper id="seq:2:launch@32,42,58,55,50" success/>)
  expect(screen.getByLabelText('反击接应与盯防')).toBeVisible()
})

it('攻守镜头共用带有透视与明暗的草皮，保留球门方向', () => {
  const m: KeyMoment = { ...academyTrial(2,'shield',true), kind:'duel' }
  m.duel!.field!.role = 'DEF'
  const { container } = render(<ReadPlay moment={m}/>)
  expect(container.querySelector('linearGradient')).toBeTruthy()
  expect(screen.getByLabelText('保护本方禁区')).toBeVisible()
})