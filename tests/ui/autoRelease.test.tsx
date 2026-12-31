import {it,expect,vi} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import {KeeperScenarios} from '../../src/ui/screens/matchday/KeeperScenarios'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {academyTrial,controlWindow,type KeyMoment} from '../../src/domain'

function props(scene:string){
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:'+scene+':retry:craft:tempo:readback:cinema:livefoot:8'}
  moment.duel!.field!.role='GK'
  return {moment,id:'seq:1:block',submit:vi.fn(),awake:false}
}

it.each(['cross','rush'])('%s 定格选边后可明确委托时机，预判允许换边，不给实时奖励',scene=>{
  const p=props(scene)
  const show=(phase:number)=><KeeperScenarios {...p} phase={phase}/>
  const v=render(show(3))
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.queryByText(/自动把握时机 ·/)).toBeNull()
  fireEvent.click(screen.getByText('左移'))
  fireEvent.click(screen.getByText(/自动把握时机 · 左/))
  expect(p.submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('预守右侧'))
  const t=controlWindow(p.moment,p.id).timing
  v.rerender(show(t))
  v.rerender(show(t+2))
  expect(p.submit.mock.calls).toEqual([[p.id+'@70,57,65,'+t+',50']])
})

it('近射的定格预选可以直接交给时机辅助，也可以取消',()=>{
  const p=props('close')
  render(<KeeperRead {...p}/>)
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('预选右侧'))
  fireEvent.click(screen.getByText(/自动把握时机 · 右/))
  expect(screen.getByText('预守右侧')).toHaveAttribute('aria-pressed','true')
  fireEvent.click(screen.getByText('取消预判'))
  expect(p.submit).not.toHaveBeenCalled()
  expect(screen.getByText('扑向左侧')).toBeVisible()
})
