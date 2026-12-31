import {it,expect,vi} from 'vitest'
import {screen,fireEvent,render} from '@testing-library/react'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {academyTrial,type KeyMoment} from '../../src/domain'

it.each(['GK','DEF'] as const)('%s 近景只给门将手套，读球时跟随改向',role=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:role==='GK'?'save':'duel',id:'km:defense:close:retry:craft:tempo:readback:cinema:livefoot:8'}
  m.duel!.field!.role=role
  render(<KeeperRead moment={m} id="seq:1:block" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('射手球衣')).toHaveAttribute('fill','#f54539')
  if(role==='DEF'){
    expect(screen.queryByLabelText('门将手套')).toBeNull()
    return
  }
  const glove=screen.getByLabelText('门将手套').firstElementChild!
  const initial=glove.getAttribute('transform')
  const pitch=screen.getByLabelText('滑动选边，松手行动')
  const drag=(clientX:number)=>({clientX,clientY:130,pointerId:1})
  fireEvent.pointerDown(pitch,drag(190))
  fireEvent.pointerMove(pitch,drag(110))
  expect(glove.getAttribute('transform')).not.toBe(initial)
  fireEvent.pointerCancel(pitch,drag(110))
  expect(glove.getAttribute('transform')).toBe(initial)
})
