import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
const moment={...academyTrial(2,'ice',false),id:'km:read:carry:lanes:craft:wing:readback:cinema:2'}

it('外旋选择左上角后仍可调力度再射门，不默认打飞',()=>{
  const submit=vi.fn()
  render(<ShotRead moment={moment} id="kick:1:curl" awake={false} submit={submit}/>)
  const power=screen.getByLabelText('射门力度')
  expect(Number(power.getAttribute('value'))).toBeLessThanOrEqual(74)
  fireEvent.click(screen.getByText('左上角'))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.change(power,{target:{value:66}})
  fireEvent.click(screen.getByRole('button',{name:/确认射门/}))
  expect(submit.mock.calls[0][0]).toMatch(/@39,12,66,/)
})
it('定格观察仍需读人，明确请求提示才展示答案',()=>{
  render(<PassRead moment={moment} id="seq:1:link" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByText('定格观察'))
  expect(screen.queryByText('空当')).toBeNull()
  fireEvent.click(screen.getByText('辅助看线'))
  expect(screen.getByText('空当')).toBeVisible()
})
