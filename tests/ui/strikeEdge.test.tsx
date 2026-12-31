import {it,expect,vi} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial,parseTouch,outsideFrame} from '../../src/domain'

function strike(id:string,x:number,y:number) {
  const submit=vi.fn()
  const moment={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:cinema:studyL:turn:56:chase:'}
  render(<ShotRead moment={moment} id={'kick:1:'+id} awake={false} submit={submit}/>)
  const pitch=screen.getByLabelText('按住足球直接划射').closest('svg')!
  Object.assign(pitch,{getBoundingClientRect:()=>({left:50,top:120,width:500,height:280}),setPointerCapture:vi.fn()})
  fireEvent.pointerDown(pitch,{clientX:300,clientY:356,pointerId:5,buttons:1})
  fireEvent.pointerUp(pitch,{clientX:50+x,clientY:120+y,pointerId:5})
  return parseTouch(submit.mock.calls[0][0])!
}

it('划到横梁上方仍能解析且不能折回门内',()=>{
  const a=strike('curl',120,-82)
  expect(a).toMatchObject({x:41,y:0})
  expect(outsideFrame(a)).toBe(true)
})
it.each([['power',85,94,86,96],['dip',85,59,86,95],['curl',85,66,60,74],['lowCorner',85,143,54,69],['panenka',250,94,36,68]] as const)(
  '%s 自然划向技术目标时能发出对应力量',(id,x,y,min,max)=>{
    const a=strike(id,x,y)
    expect(a.power).toBeGreaterThanOrEqual(min)
    expect(a.power).toBeLessThanOrEqual(max)
  })

it('外旋开始就显示场内时机，不展开数字也能看清窗口',()=>{
  const moment={...academyTrial(1,'ice',true),id:'km:read:craft:wing:cinema:77:chase:'}
  render(<ShotRead moment={moment} id="kick:1:curl" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('场内出脚时机')).toHaveTextContent('等一等')
  expect(screen.getByLabelText('场内出脚时机')).toHaveAttribute('data-window','36–75')
})
