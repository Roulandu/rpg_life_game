import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'

it('门将定格可以预选方向，恢复后仍要亲自把握时机',()=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:close:retry:craft:tempo:readback:cinema:livefoot:8'}
  moment.duel!.field!.role='GK'
  const submit=vi.fn()
  render(<KeeperRead moment={moment} id="seq:1:block" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('预选左侧'))
  fireEvent.click(screen.getByText('预选右侧'))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(/恢复实时/))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('现在扑右侧'))
  expect(submit.mock.calls[0][0]).toMatch(/@70,57,65,\d+,51/)
})
