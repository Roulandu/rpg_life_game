import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {academyTrial,type KeyMoment} from '../../src/domain'

it.each(['close','rush'])('%s 遇到延迟变向先看动作，定格不显示绿区，切辅助后可拖动',scene=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:'+scene+':retry:craft:tempo:readback:cinema:livefoot:disguise:8'}
  moment.duel!.field!.role='GK'
  render(<KeeperRead moment={moment} id="seq:1:block" awake={false} submit={vi.fn()}/>)
  expect(screen.getByText(/延迟变向/)).toBeVisible()
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.queryByLabelText(/扑救区间|出击区间/)).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:/辅助拖动/}))
  expect(screen.getByLabelText(/扑救区间|出击区间/)).toBeVisible()
  expect(screen.getByRole('slider')).toBeVisible()
})
