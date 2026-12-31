import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent,within} from '@testing-library/react'
import {DirectionLock} from '../../src/ui/screens/matchday/DirectionLock'

function play(){
  const take=vi.fn()
  const focus=vi.fn()
  const view=(watch:boolean)=><DirectionLock labels={['封住左路','封住右路']} focus={focus} watch={watch} take={take}/>
  const game=render(view(false))
  const rack=screen.getByLabelText('固定出手区')
  const left=within(rack).getByText('封住左路')
  rack.getBoundingClientRect=()=>new DOMRect(0,0,320,48)
  const drag=(type:string,x:number)=>{
    const e=new MouseEvent('pointer'+type,{clientX:x,bubbles:true})
    fireEvent(left,Object.assign(e,{pointerId:9}))
  }
  return {drag,rack,left,take,focus,pause:(watch:boolean)=>game.rerender(view(watch))}
}

it('定格时手动出脚仍在原位，预选与恢复不移到另一排',()=>{
  const {pause,left,rack,take}=play()
  pause(true)
  expect(within(rack).getByText('封住左路')).toBe(left)
  const choice=screen.getByText('预选左侧')
  expect(choice.parentElement).toBe(left.parentElement)
  fireEvent.click(choice)
  pause(false)
  expect(screen.getByText('现在封住左路')).toBe(left)
  fireEvent.click(left)
  expect(take).toHaveBeenCalledExactlyOnceWith(30)
})

it('按住左键观察，滑到右侧，抬手与后续原生点击只可提交一次',()=>{
  const {drag,left,take,focus}=play()
  drag('down',40)
  expect(focus).toHaveBeenLastCalledWith(true)
  drag('move',250)
  expect(screen.getByText(/松手封住右路/)).toBeVisible()
  drag('up',250)
  fireEvent.click(left,{detail:1})
  expect(take).toHaveBeenCalledExactlyOnceWith(70)
  expect(focus).toHaveBeenLastCalledWith(false)
})

it('变向后被系统取消，清除临时方向并恢复速度',()=>{
  const {drag,take,focus}=play()
  drag('down',65)
  drag('move',268)
  drag('cancel',268)
  drag('up',268)
  expect(take).not.toHaveBeenCalled()
  expect(focus).toHaveBeenLastCalledWith(false)
})
