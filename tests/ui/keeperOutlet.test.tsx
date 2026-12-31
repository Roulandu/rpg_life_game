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
