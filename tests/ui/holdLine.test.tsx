import {act,render,screen,fireEvent} from '@testing-library/react'
import {it,vi,expect,afterEach} from 'vitest'
import {academyTrial,controlWindow,type KeyMoment} from '../../src/domain'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {PressTrap} from '../../src/ui/screens/matchday/PressTrap'
import {KeeperScenarios} from '../../src/ui/screens/matchday/KeeperScenarios'

const m:KeyMoment={...academyTrial(2,'shield',true),kind:'save',id:'km:defense:close:retry:lanes:craft:tempo:wing:readback:cinema:2'}
const id='seq:1:block'
const timing=controlWindow(m,id).timing
const cross={...m,id:m.id.replace('close','cross')}
const props={moment:cross,id,awake:false}
const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
afterEach(()=>vi.unstubAllGlobals())
it('来球之前可改守另一侧，到触球时只交一次选择且不给手操时机奖励',()=>{
  const submit=vi.fn()
  const renderAt=(phase:number)=><KeeperScenarios {...props} phase={phase} submit={submit}/>
  const view=render(renderAt(5))
  click('预判选边')
  click('预守左侧')
  click('预守右侧')
  expect(submit).not.toHaveBeenCalled()
  const beat=controlWindow(cross,id).timing
  view.rerender(renderAt(beat))
  view.rerender(renderAt(beat+3))
  expect(submit.mock.calls).toEqual([[id+'@70,57,65,'+beat+',50']])
})
it('过晚选边时等下一次起脚，可取消预判',()=>{
  const submit=vi.fn()
  const view=render(<KeeperScenarios {...props} phase={98} submit={submit}/>)
  click('预判选边')
  click('预守左侧')
  expect(screen.getByText(/下一轮/)).toBeVisible()
  click('取消预判')
  view.rerender(<KeeperScenarios {...props} phase={controlWindow(cross,id).timing} submit={submit}/>)
  expect(submit).not.toHaveBeenCalled()
})
it('协防和近射能提前压住一边，保留手动出脚',()=>{
  const p={...props,moment:m,submit:vi.fn()}
  const view=render(<KeeperRead {...p}/>)
  click('预判选边')
  click('预守左侧')
  click('取消预判')
  click('扑向右侧')
  expect(p.submit).toHaveBeenCalledOnce()
  view.rerender(<PressTrap {...p} moment={{...m,kind:'duel'}} id="seq:1:link"/>)
  click('预判选边')
  click('预守右侧')
  expect(screen.getByText('预守右侧')).toHaveAttribute('aria-pressed','true')
})
it('定格读球恢复后从原帧继续，不让后台跑动偷走窗口',()=>{
  let next:FrameRequestCallback=()=>{}
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>{next=cb;return 1})
  vi.stubGlobal('cancelAnimationFrame',()=>{next=()=>{}})
  const submit=vi.fn()
  render(<KeeperRead moment={m} id={id} awake={false} submit={submit}/>)
  act(()=>next(0))
  act(()=>next(260))
  click('定格读球')
  act(()=>next(2040))
  click('恢复实时')
  act(()=>next(2300))
  click('扑向左侧')
  expect(submit.mock.calls[0][0]).toContain(',65,10,')
  expect(timing).toBeGreaterThan(10)
})
