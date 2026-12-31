import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,render,fireEvent,screen} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'

afterEach(cleanup)
it('实战不直接显示时机答案，开辅助后可手动调节且不记实战奖励',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:close:retry:lanes:craft:20'}
  m.duel!.field!.role='GK'
  const submit=vi.fn()
  render(<KeeperRead moment={m} id="seq:1:block" awake={false} submit={submit}/>)
  expect(screen.queryByLabelText('触球时机环')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'扑向左侧'}))
  expect(submit.mock.calls[0][0]).toMatch(/,51$/)
  fireEvent.click(screen.getByRole('button',{name:'定格读球'}))
  expect(screen.getByLabelText('触球时机环')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'扑向右侧'}))
  expect(submit.mock.calls[1][0]).toMatch(/,50$/)
})
