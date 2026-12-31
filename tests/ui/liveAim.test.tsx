import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent,within} from '@testing-library/react'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial} from '../../src/domain'
it('定格恢复后，确认键旁有仍在运行的出脚窗口',()=>{
  const moment={...academyTrial(1,'ice',true),id:'km:read:craft:wing:cinema:55:chase:'}
  render(<ShotRead moment={moment} id="kick:1:curl" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByText('定格瞄准'))
  fireEvent.click(screen.getByText('恢复实时'))
  fireEvent.click(screen.getByText('左上角'))
  const prepare=within(screen.getByLabelText('射门准备'))
  expect(prepare.getByText(/只锁方向/)).toHaveTextContent('时机仍在走')
  expect(prepare.getByLabelText('射门出脚窗口')).toHaveTextContent('36–75')
  expect(prepare.getByText('确认射门')).toBeEnabled()
})
