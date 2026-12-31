import {expect,it,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {academyTrial,type KeyMoment} from '../../src/domain'

it.each(['左','右'])('定格再恢复，%s侧预选和出手在同一格',side=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:close:retry:craft:tempo:readback:cinema:livefoot:8'}
  moment.duel!.field!.role='GK'
  const submit=vi.fn()
  render(<KeeperRead moment={moment} id="seq:1:block" submit={submit} awake={false}/>)
  fireEvent.click(screen.getByText('定格读球'))
  const key=screen.getByText('预选'+side+'侧')
  const rack=screen.getByLabelText('固定出手区')
  expect(rack.compareDocumentPosition(screen.getByText(/恢复实时/)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(key)
  fireEvent.click(screen.getByText(/恢复实时/))
  const live=screen.getByText('现在扑'+side+'侧')
  expect(live).toBe(key)
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(live)
  expect(submit).toHaveBeenCalledOnce()
})
