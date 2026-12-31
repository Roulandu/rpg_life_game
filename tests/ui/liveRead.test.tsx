import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {PressTrap} from '../../src/ui/screens/matchday/PressTrap'
const moment:KeyMoment={...academyTrial(6,'shield',true),kind:'duel',id:'km:defense:retry:track:lanes:craft:tempo:finish:wing:readback:1'}
it('跑动中的传球线路不给答案，定格可以请求路线提示',()=>{
  render(<PassRead moment={moment} id="seq:2:reset" awake={false} submit={vi.fn()}/>)
  expect(screen.queryByText('空当')).toBeNull()
  fireEvent.click(screen.getByText('定格观察'))
  expect(screen.getByText('空当')).toBeVisible()
})
it('定格只暂停协防，另开辅助才可以回拨时间',()=>{
  render(<PressTrap moment={moment} id="seq:1:link" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.queryByRole('slider')).toBeNull()
  fireEvent.click(screen.getByText('辅助调时'))
  expect(screen.getByRole('slider')).toBeVisible()
})
