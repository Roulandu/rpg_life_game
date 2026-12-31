import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {AerialRead} from '../../src/ui/screens/matchday/AerialRead'
import {academyTrial,type KeyMoment} from '../../src/domain'

it.each(['attack','defend'])('角球 %s 先站好再让人开球，看提示期间不能提前出手',end=>{
  const moment:KeyMoment={...academyTrial(1,'ice',false),kind:'headerDuel',id:'km:air:'+end+':km:read:lanes:craft:wing:readback:cinema:2'}
  const submit=vi.fn()
  render(<AerialRead moment={moment} id="seq:1:shoot" awake={false} submit={submit}/>)
  if(end==='defend')fireEvent.click(screen.getByText('封前点'))
  expect(screen.getByText('起跳 · 顶向左侧')).toBeDisabled()
  expect(screen.getByLabelText('起跳区间')).toHaveTextContent('当前 0')
  fireEvent.click(screen.getByText('准备好了 · 开角球'))
  expect(screen.getByText('起跳 · 顶向左侧')).toBeEnabled()
  expect(submit).not.toHaveBeenCalled()
})
