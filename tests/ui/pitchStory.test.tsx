import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { AcademyScreen } from '../../src/ui'
import { renderWithRouter } from './renderScreen'

afterEach(cleanup)
it('先读球场再选招，终场比分和最后一脚可回放', () => {
  renderWithRouter(<AcademyScreen />, { initialEntries: ['/academy?story=1'] })
  expect(screen.getByRole('img', { name: /观察跑位/ })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /撞墙传切/ }))
  fireEvent.keyDown(screen.getByRole('button', { name: /瞄准/ }), { key: 'Enter' })
  fireEvent.click(screen.getByRole('button', { name: /起脚射门|回防落位/ }))
  fireEvent.keyDown(screen.getByRole('button', { name: /瞄准/ }), { key: 'Enter' })
  if (screen.queryByRole('button', { name: /跟进补射/ })) {
    fireEvent.click(screen.getByRole('button', { name: /跟进补射/ }))
    fireEvent.keyDown(screen.getByRole('button', { name: /瞄准/ }), { key: 'Enter' })
  }
  expect(screen.getByText(/终场比分/)).toBeVisible()
  expect(screen.getByRole('img', { name: /触球回放/ })).toBeVisible()
})

import { RecordedTouch } from '../../src/ui/screens/matchday/DuelReplay'

it.each(['link', 'solo', 'safe', 'masterBlock', 'launch'])('门将的约定、绝技和快发保持门线视角 %s', key => {
  renderWithRouter(<RecordedTouch id={'seq:1:' + key + '@27,51'} success keeper />)
  expect(screen.getByLabelText(/门线视角/)).toBeInTheDocument()
})

import { ReadPlay } from '../../src/ui/screens/matchday/ReadPlay'
import { academyTrial, type KeyMoment } from '../../src/domain'
import { vi } from 'vitest'

it('中卫回身保护本方禁区，队友能直接点选约定', () => {
  const m: KeyMoment = { ...academyTrial(0, 'shield', false), kind: 'clearance', plan: 'link' }
  m.duel!.field!.role = 'DEF'
  const aim = vi.fn()
  const option = { ...m.options[0], id: 'seq:1:link', labelZh: '约定 · 协防包夹' }
  renderWithRouter(<ReadPlay moment={m} options={[option]} aim={aim} />)
  expect(screen.getByLabelText('保护本方禁区')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /约定/ }))
  expect(aim).toHaveBeenCalledWith('seq:1:link')
})

it('点球只有主罚者和门将，禁区里没有阻挡射门的后卫', () => {
  const m: KeyMoment = { ...academyTrial(0, 'ice', false), kind: 'penalty' }
  renderWithRouter(<ReadPlay moment={m} />)
  const spot = screen.getByLabelText('点球对决')
  expect(spot.querySelectorAll('text')).toHaveLength(2)
})

import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'

it('门将预判依据摆腿选边，两侧输入不同，出击时机可复算', () => {
  const m = academyTrial(0, 'shield', true)
  m.duel!.field!.role = 'GK'
  const option = { ...m.options[0], id: 'seq:1:masterBlock' }
  const submit = vi.fn()
  renderWithRouter(<DuelPitch moment={m} option={option} awake={false} submit={submit} />)
  expect(screen.getByText(/看支撑脚/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '扑向左侧' }))
  expect(submit).toHaveBeenCalledWith(expect.stringMatching(/^seq:1:masterBlock@30,57,65,\d+,50$/))
})

it('后卫根据带球人重心封线，出球不再使用扑救控件', () => {
  const m = academyTrial(0, 'shield', true)
  const option = { ...m.options[0], id: 'seq:1:anticipate' }
  const submit = vi.fn()
  renderWithRouter(<DuelPitch moment={m} option={option} awake={false} submit={submit} />)
  fireEvent.click(screen.getByRole('button', { name: '封住右路' }))
  expect(submit).toHaveBeenCalledWith(expect.stringMatching(/^seq:1:anticipate@70,57,65,\d+,50$/))
})

it('头球解围要看传中起跳，控球出压用传球落点', () => {
  const m = academyTrial(0, 'shield', true)
  const option = { ...m.options[0], id: 'kick:1:block' }
  const submit = vi.fn()
  const ui = renderWithRouter(<DuelPitch moment={{ ...m, kind: 'headerDuel' }} option={option} awake={false} submit={submit} />)
  fireEvent.click(screen.getByRole('button', { name: '起跳 · 顶向左侧' }))
  expect(submit).toHaveBeenCalledOnce()
  ui.unmount()
  renderWithRouter(<DuelPitch moment={{ ...m, kind: 'clearance' }} option={option} awake={false} submit={submit} />)
  expect(screen.getByRole('button', { name: /瞄准目标/ })).toBeVisible()
})

it('单刀面对门将时禁区不再出现盯防后卫', () => {
  const m: KeyMoment = { ...academyTrial(0, 'burst', false), kind: 'oneOnOne' }
  renderWithRouter(<ReadPlay moment={m} />)
  const encounter = screen.getByLabelText('单刀对决')
  expect(encounter.querySelectorAll('text')).toHaveLength(2)
})

import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'
it('回归: 门将看得到来球、扑向和具体早晚，重新出球之后仍能复看', () => {
  const m = academyTrial(1, 'shield', true)
  m.duel!.field!.role = 'GK'
  m.kind = 'save'
  m.roll = 0
  m.sequence = ['seq:1:block@30,57,65,8,50', 'seq:2:launch@31,42,58,55,50']
  renderWithRouter(<DuelReplay moment={m} />)
  expect(screen.getByText(/来球.*侧/)).toBeVisible()
  expect(screen.getByText(/扑向左侧/)).toBeVisible()
  expect(screen.getByText(/过早/)).toBeVisible()
})


it('点球手操可以读取门将重心，门线预览场上只有一颗球', () => {
  const m = academyTrial(0, 'shield', true)
  m.duel!.field!.role = 'GK'
  const view = renderWithRouter(<ReadPlay moment={m} />)
  const line = screen.getByLabelText('门线视角')
  expect(line.querySelectorAll('circle[fill="white"]')).toHaveLength(1)
  view.unmount()
  const shot = { ...academyTrial(0, 'ice', false), id: 'km:read:penalty:1:78', kind: 'penalty' as const }
  const option = { ...shot.options[0], id: 'kick:1:panenka', goalOnSuccess: true }
  renderWithRouter(<DuelPitch moment={shot} option={option} awake={false} submit={vi.fn()} />)
  expect(screen.getByRole('button', { name: /挑向中路/ })).toBeVisible()
  expect(screen.getByText(/门将重心/)).toBeVisible()
})

it('断球成功后出球失误能从第二步重练，原比赛轨迹不变', async () => {
  const { RetryOutlet } = await import('../../src/ui/screens/matchday/RetryOutlet')
  const m = academyTrial(1, 'shield', true)
  m.kind = 'duel'
  m.duel!.field!.role = 'DEF'
  m.roll = 0
  m.sequence = ['seq:1:block', 'seq:2:launch@100,95,0,0,0']
  const before = JSON.stringify(m)
  renderWithRouter(<RetryOutlet moment={m} />)
  fireEvent.click(screen.getByText(/从断球后重练/))
  fireEvent.click(screen.getByRole('button', { name: /稳住球权/ }))
  fireEvent.keyDown(screen.getByRole('button', { name: /瞄准目标/ }), { key: 'Enter' })
  expect(screen.getByText(/练习结果/)).toBeVisible()
  expect(JSON.stringify(m)).toEqual(before)
})



it.each(['rush', 'cross'])('守门场景 %s 先移动站位，再读时机出击', scene => {
  const m = academyTrial(0, 'shield', true)
  m.duel!.field!.role = 'GK'
  m.kind = 'save'
  m.id = 'km:defense:' + scene + ':1'
  const submit = vi.fn()
  renderWithRouter(<DuelPitch moment={m} option={{ ...m.options[0], id: 'seq:1:block' }} awake={false} submit={submit} />)
  const action = screen.getByRole('button', { name: scene === 'cross' ? '起跳摘球' : '倒地封堵' })
  expect(action).toBeDisabled()
  fireEvent.click(screen.getByRole('button', {name:'左移'}))
  fireEvent.click(screen.getByRole('button', {name:'右移'}))
  fireEvent.click(action)
  expect(submit).toHaveBeenCalledWith(expect.stringMatching(/^seq:1:block@70,57,65,/))
})
