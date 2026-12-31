import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {PressTrap} from '../../src/ui/screens/matchday/PressTrap'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'

it.each([PressTrap,KeeperRead])('中卫暂停选方向，恢复之后出脚才结算',Component=>{
  const moment={...academyTrial(6,'shield',true),kind:'duel' as const,id:'km:defense:close:retry:craft:tempo:readback:cinema:livefoot:1'}
  moment.duel!.field!.role='DEF'
  const submit=vi.fn()
  render(<Component moment={moment} id="seq:1:link" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('预选右侧'))
  fireEvent.click(screen.getByText(/恢复实时|恢复跑动/))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(/现在.*右/))
  expect(submit.mock.calls[0][0]).toMatch(/@70,57,65,\d+,51/)
})
