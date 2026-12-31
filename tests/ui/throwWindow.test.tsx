import {it,vi,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {KeeperThrow} from '../../src/ui/screens/matchday/KeeperOutlet'
import {academyTrial,passLane} from '../../src/domain'

it('门将手抛前预告前锋的变向时机，轻点与实际交付相同',()=>{
  const m={...academyTrial(2,'shield',true),id:'km:defense:close:line:cinema:82',kind:'save' as const}
  const id='seq:2:throw'
  const submit=vi.fn()
  render(<KeeperThrow moment={m} id={id} awake={false} submit={submit}/>)
  const lane=passLane(m,id,0)
  const bar=screen.getByLabelText('手抛出手窗口')
  expect(bar).toHaveTextContent('第 '+lane.switchAt+' 格变向')
  expect(bar).toHaveTextContent(lane.open+'翼可接')
  fireEvent.click(screen.getByText('抛向'+lane.open+'翼'))
  expect(submit).toHaveBeenCalledWith(id+'@'+(lane.side<0?76:24)+',42,48,0,50')
})
