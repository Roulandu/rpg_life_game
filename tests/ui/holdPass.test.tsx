import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {academyTrial,passLane} from '../../src/domain'

const m={...academyTrial(3,'vision',false),id:'km:read:lanes:craft:wing:rushline:readback:cinema:2'}
const id='seq:1:split'
it('按住按钮标出自己所选与对手防线，松开前可以取消',()=>{
  const submit=vi.fn()
  const lane=passLane(m,id,0)
  render(<PassRead moment={m} id={id} submit={submit} awake={false}/>)
  const left=screen.getByLabelText('送向左路')
  expect(left).toHaveTextContent('按住锁定')
  fireEvent.pointerDown(left)
  expect(screen.getByText(/已锁定防线/)).toHaveTextContent('瞄准左路')
  expect(screen.getByLabelText(lane.blocked+'路接应')).toHaveTextContent('封锁')
  expect(screen.getByLabelText(lane.open+'路接应')).toHaveTextContent('空当')
  expect(left).toHaveTextContent(lane.open==='左'?'松手传球':'直传被封')
  fireEvent.pointerCancel(left)
  expect(submit).not.toHaveBeenCalled()
})
it('双人封锁时明确能出球的时段，定格期间不会提示继续等待',()=>{
  const moment={...m,pressureRead:true}
  render(<PassRead moment={moment} id={id} submit={vi.fn()} awake={false}/>)
  const window=screen.getByLabelText('双人封锁出球时机')
  expect(window).toHaveTextContent(/出球区间.*当前 0.*等/)
  fireEvent.pointerDown(screen.getByLabelText('送向右路'))
  expect(window).toHaveTextContent(/两路都被封/)
})


it('按住传球按钮滑到另一边可变线，向上移出操作区取消',()=>{
  const submit=vi.fn()
  render(<PassRead moment={m} id={id} submit={submit} awake={false}/>)
  const left=screen.getByLabelText('送向左路')
  vi.spyOn(left.parentElement!,'getBoundingClientRect').mockReturnValue(new DOMRect(0,200,320,64))
  const at=(clientX:number,clientY:number)=>({clientX,clientY,buttons:1,pointerId:1})
  fireEvent.pointerDown(left,at(50,225))
  fireEvent.pointerMove(left,at(244,225))
  expect(screen.getByText(/已锁定防线/)).toHaveTextContent('瞄准右路')
  fireEvent.click(left,{detail:1})
  expect(submit.mock.calls[0][0]).toMatch(/@76,/)
  fireEvent.pointerDown(left,at(50,225))
  fireEvent.pointerMove(left,at(50,130))
  fireEvent.click(left,{detail:1})
  expect(submit).toHaveBeenCalledOnce()
})
