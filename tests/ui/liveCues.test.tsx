import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'

it('实时扑救无需暂停即可打开和关闭区间',()=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:close:retry:craft:tempo:readback:cinema:livefoot:8'}
  moment.duel!.field!.role='GK'
  render(<KeeperRead moment={moment} id="seq:1:block" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByText('显示实时区间'))
  expect(screen.getByLabelText('扑救区间')).toBeVisible()
  expect(screen.getByText('定格读球')).toBeVisible()
  fireEvent.click(screen.getByText('隐藏实时区间'))
  expect(screen.queryByLabelText('扑救区间')).toBeNull()
})
it('外旋射门在确认前即可查出脚窗口，启用后不会定格',()=>{
  const moment={...academyTrial(1,'ice',true),id:'km:read:craft:wing:cinema:55:chase:'}
  render(<ShotRead moment={moment} id="kick:1:curl" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByText('显示实时区间'))
  fireEvent.click(screen.getByText('左上角'))
  expect(screen.getByLabelText('射门出脚窗口')).toHaveTextContent('36–75')
  expect(screen.getByText('确认射门')).toBeVisible()
})
