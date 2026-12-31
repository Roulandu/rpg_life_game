import {it,expect,vi} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import {KeeperScenarios} from '../../src/ui/screens/matchday/KeeperScenarios'
import {DirectionLock} from '../../src/ui/screens/matchday/DirectionLock'
import {academyTrial,type KeyMoment} from '../../src/domain'

it('预选后恢复实时保留选边，亲自出手才结算',()=>{
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:cross:retry:craft:tempo:readback:cinema:livefoot:8'}
  moment.duel!.field!.role='GK'
  const submit=vi.fn()
  render(<KeeperScenarios moment={moment} id="seq:1:block" awake={false} submit={submit} phase={4}/>)
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('右移'))
  expect(screen.getByText(/恢复后亲自出手/)).toBeVisible()
  fireEvent.click(screen.getByText(/恢复实时/))
  expect(screen.getByText(/手动 · 已选右侧/)).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
})
it('近射预先选边后看得见手动出手状态',()=>{
  const take=vi.fn()
  const show=(watch:boolean)=><DirectionLock keeper watch={watch} labels={['扑向左侧','扑向右侧']} take={take}/>
  const v=render(show(true))
  fireEvent.click(screen.getByText('预选左侧'))
  v.rerender(show(false))
  expect(screen.getByText(/手动 · 已选左侧/)).toBeVisible()
  fireEvent.click(screen.getByText('现在扑左侧'))
  expect(take).toHaveBeenCalledWith(30)
})
