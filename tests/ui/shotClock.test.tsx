import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial} from '../../src/domain'

it('正式赛定格只读门将，主动选择辅助才可以自行调时',()=>{
  const moment={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:cinema:56:chase:'}
  const submit=vi.fn()
  render(<ShotRead moment={moment} id="seq:2:shoot" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格瞄准'))
  expect(screen.queryByLabelText('出脚时机')).toBeNull()
  expect(screen.queryByText('左角')).toBeNull()
  fireEvent.click(screen.getByText('辅助瞄准'))
  expect(screen.getByLabelText('出脚时机')).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
})
