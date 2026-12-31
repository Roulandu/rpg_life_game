import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial, type KeyMoment} from '../../src/domain'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'

it('门将手抛反击有独立近场视角，选择接球人',()=>{
  const moment:KeyMoment={...academyTrial(4,'shield',true),kind:'save',id:'km:defense:rush:retry:lanes:craft:1'}
  moment.duel!.field!.role='GK'
  const submit=vi.fn()
  render(<DuelPitch awake={false} submit={submit} moment={moment} option={{...moment.options[0],id:'seq:2:throw'}}/>)
  expect(screen.getByLabelText('手抛反击')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'抛向右翼'}))
  expect(submit.mock.calls[0][0]).toMatch(/^seq:2:throw@76,/)
})

it('上一条手抛反击测试退出后没有遗留的门将动画',()=>{
  expect(screen.queryByLabelText('手抛反击')).toBeNull()
})


import {ThrowReplay} from '../../src/ui/screens/matchday/KeeperOutlet'
import {passLane} from '../../src/domain'
it('手抛被截时标记前锋的变向和原投掷侧的可用窗口',()=>{
  const m:KeyMoment={...academyTrial(2,'shield',true),kind:'save',id:'km:defense:cross:retry:lanes:craft:2'}
  m.duel!.field!.role='GK'
  const id='seq:2:throw'
  const d=passLane(m,id,92)
  render(<ThrowReplay moment={m} id={id+'@'+(d.side<0?24:76)+',42,48,92,50'}/>)
  const line=screen.getByLabelText('手抛时机复盘')
  expect(line).toHaveTextContent('第 '+d.switchAt+' 格变向')
  expect(line).toHaveTextContent('第 92 格')
  expect(line).toHaveTextContent('被截')
  expect(line).toHaveTextContent('0–'+(d.switchAt-1))
})
