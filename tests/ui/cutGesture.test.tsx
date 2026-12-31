import {render,screen,cleanup,fireEvent} from '@testing-library/react'
import {it,expect,vi,afterEach} from 'vitest'
import {academyTrial} from '../../src/domain'
import {Dribble} from '../../src/ui/screens/matchday/Dribble'

afterEach(cleanup)
function carry(){
  const submit=vi.fn()
  render(<Dribble moment={academyTrial(2,'burst',false)} id="solo" awake={false} submit={submit}/>)
  const pitch=screen.getByLabelText('虚晃与防守补位')
  pitch.getBoundingClientRect=()=>new DOMRect(0,0,500,310)
  Object.assign(pitch,{setPointerCapture:vi.fn(),hasPointerCapture:()=>false})
  const drag=(type:string,clientX:number,pointerId=1)=>{
    const event=new MouseEvent('pointer'+type,{bubbles:true,clientX})
    fireEvent(pitch,Object.assign(event,{pointerId}))
  }
  return {submit,drag}
}
it('看见两次划动的方向并能中途改线，抬手只有一次提交',()=>{
  const {submit,drag}=carry()
  drag('down',250)
  drag('move',50)
  expect(screen.getByText('左晃 · 松手做假动作')).toBeVisible()
  drag('up',50)
  drag('down',250)
  drag('move',430)
  drag('down',100,2)
  drag('up',100,2)
  expect(screen.getByLabelText('切入轨迹')).toHaveAttribute('data-lane','78')
  expect(screen.getByText('右切 · 松手突破')).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
  drag('up',430)
  drag('up',430)
  expect(submit).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^solo@78,31,65,\d+,20$/))
})
it('切入手势被打断可重划，无需重复虚晃',()=>{
  const {submit,drag}=carry()
  drag('down',450)
  drag('up',450)
  drag('down',210)
  drag('cancel',225)
  drag('up',225)
  expect(submit).not.toHaveBeenCalled()
  expect(screen.getByText(/划动中断.*重新切入/)).toBeVisible()
  drag('down',350)
  drag('up',240)
  expect(submit).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^solo@50,31,65,\d+,80$/))
})
