import {it,expect,vi} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial} from '../../src/domain'

function setup(){
  const submit=vi.fn()
  const moment={...academyTrial(1,'ice',true),id:'km:read:wing:cinema:54:chase:'}
  render(<ShotRead moment={moment} id="seq:2:shoot" submit={submit} awake/>)
  const pitch=screen.getByLabelText('门将视线').closest('svg')!
  Object.assign(pitch,{getBoundingClientRect:()=>({left:0,top:0,width:500,height:280}),setPointerCapture:vi.fn(),hasPointerCapture:()=>true})
  const touch=(clientX:number,clientY:number)=>({buttons:1,clientX,clientY,pointerId:21})
  return {pitch,submit,touch}
}

it('从球起手先瞄右再改左，只在抬手时按最终落点和力度打门',()=>{
  const {pitch,submit,touch}=setup()
  fireEvent.pointerDown(pitch,touch(250,236))
  fireEvent.pointerMove(pitch,touch(415,87))
  expect(screen.getByLabelText('划射准星')).toHaveTextContent('右角')
  expect(submit).not.toHaveBeenCalled()
  fireEvent.pointerUp(pitch,touch(85,94))
  expect(submit).toHaveBeenCalledOnce()
  expect(submit.mock.calls[0][0]).toMatch(/^seq:2:shoot@39,16,66,\d+,50!$/)
})

it.each(['return','cancel'])('球上划射 %s 中止不提交、不遗留预选',mode=>{
  const {pitch,submit,touch}=setup()
  fireEvent.pointerDown(pitch,touch(250,236))
  fireEvent.pointerMove(pitch,touch(107,66))
  if(mode==='return')fireEvent.pointerUp(pitch,touch(247,232))
  else fireEvent.pointerCancel(pitch,touch(107,66))
  expect(submit).not.toHaveBeenCalled()
  expect(screen.queryByLabelText('射门准备')).toBeNull()
  expect(screen.queryByLabelText('划射准星')).toBeNull()
  expect(screen.getByLabelText('射门力度')).toHaveValue('77')
})

it('点门框仍走确认流程，定格时滑动不能偷跑',()=>{
  const {pitch,submit,touch}=setup()
  fireEvent.click(screen.getByText('定格瞄准'))
  fireEvent.pointerDown(pitch,touch(250,236))
  fireEvent.pointerUp(pitch,touch(80,70))
  expect(screen.queryByLabelText('射门准备')).toBeNull()
  fireEvent.click(screen.getByText('恢复实时'))
  fireEvent.pointerDown(pitch,touch(80,70))
  fireEvent.pointerUp(pitch,touch(80,70))
  expect(submit).not.toHaveBeenCalled()
  expect(screen.getByText('确认射门')).toBeVisible()
})
