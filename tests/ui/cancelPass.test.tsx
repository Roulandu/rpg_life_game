import {expect,it,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {academyTrial} from '../../src/domain'

it('传球按住改线后可以滑回脚下松手，继续跑动再传',()=>{
  const m={...academyTrial(2,'vision',false),pressureRead:true,id:'km:read:lanes:craft:wing:rushline:readback:cinema:2'}
  const submit=vi.fn()
  render(<PassRead moment={m} id="seq:1:split" submit={submit} awake={false}/>)
  const pitch=screen.getByLabelText('观察封堵与接应')
  Object.assign(pitch,{getBoundingClientRect:()=>({top:0,left:0,width:500,height:310}),
    setPointerCapture:vi.fn(),hasPointerCapture:()=>true})
  const at=(clientX:number,clientY:number)=>({clientX,clientY,pointerId:1,buttons:1})
  fireEvent.pointerDown(pitch,at(80,75))
  expect(screen.getByLabelText('收回传球')).toHaveTextContent('滑回取消')
  fireEvent.pointerMove(pitch,at(251,256))
  expect(screen.getByLabelText('收回传球')).toHaveTextContent('松手取消')
  fireEvent.pointerUp(pitch,at(251,256))
  expect(submit).not.toHaveBeenCalled()
  expect(screen.queryByLabelText('收回传球')).toBeNull()
  fireEvent.pointerDown(pitch,at(250,267))
  fireEvent.pointerUp(pitch,at(418,113))
  expect(submit.mock.calls[0][0]).toMatch(/@76,42,58,/)
})
