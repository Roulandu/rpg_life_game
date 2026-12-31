import {it,expect,afterEach,vi} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'
import {academyTrial,type KeyMoment} from '../../src/domain'
afterEach(cleanup)

it.each([
  ['save','close','block'],['save','rush','anticipate'],['save','cross','block'],
  ['duel','retry','link'],['duel','retry','block'],['duel','retry','slide'],['headerDuel','air','shoot'],
] as const)('在场上横划选择方向，取消和收手不过早触发 %s %s %s',(kind,scene,action)=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind,id:'km:defense:'+scene+':retry:lanes:craft:tempo:4'}
  if(kind==='save') m.duel!.field!.role='GK'
  const submit=vi.fn()
  const id='seq:1:'+action
  render(<DuelPitch moment={m} option={{...m.options[0],id}} awake={false} submit={submit}/>)
  const field=screen.getByLabelText('滑动选边，松手行动')
  const drag=(clientX:number)=>({pointerId:7,clientX,clientY:150,buttons:1})
  fireEvent.pointerDown(field,drag(170))
  fireEvent.pointerMove(field,drag(80))
  expect(field).toHaveTextContent('左侧')
  fireEvent.pointerCancel(field,drag(80))
  fireEvent.pointerDown(field,drag(170))
  fireEvent.pointerUp(field,drag(173))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.pointerDown(field,drag(170))
  fireEvent.pointerMove(field,drag(90))
  fireEvent.pointerMove(field,drag(250))
  expect(field).toHaveTextContent('右侧')
  fireEvent.pointerUp(field,drag(250))
  expect(submit).toHaveBeenCalledTimes(1)
  expect(Number(submit.mock.calls[0][0].split('@')[1].split(',')[0])).toBeGreaterThan(50)
})

import {controlWindow,sequenceView,touchTarget} from '../../src/domain'
import {DuelReplay} from '../../src/ui/screens/matchday/DuelReplay'

it('角球定格显示实际有效区间，边界内成功，晚一格明确提示并偏出',()=>{
  const m:KeyMoment={...academyTrial(0,'ice',false),kind:'headerDuel',id:'km:air:attack:km:read:lanes:craft:tempo:4'}
  const submit=vi.fn()
  const id='seq:1:shoot'
  const w=controlWindow(m,id)
  const end=w.timing+w.radius+3
  render(<DuelPitch moment={m} option={{...m.options[0],id}} awake={false} submit={submit}/>)
  fireEvent.click(screen.getByRole('button',{name:'定格读球'}))
  const slider=screen.getByLabelText('调整触球时机')
  function aim(time:number){
    fireEvent.change(slider,{target:{value:String(time)}})
    fireEvent.click(screen.getByRole('button',{name:'起跳 · 顶向'+(touchTarget(m,id).x<50?'左':'右')+'侧'}))
    return {...m,sequence:[submit.mock.calls.at(-1)![0]]}
  }
  expect(sequenceView(aim(end))?.last?.success).toBe(true)
  expect(screen.getByLabelText('起跳区间')).toHaveTextContent('现在起跳')
  const late=aim(end+1)
  expect(screen.getByLabelText('起跳区间')).toHaveTextContent('晚了 1 格')
  expect(sequenceView(late)?.last?.success).toBe(false)
  cleanup()
  render(<DuelReplay moment={late}/>)
  expect(screen.getByLabelText('争顶结果')).toHaveTextContent('晚了 1 格')
  expect(screen.getByLabelText('边路传中 · 空中争顶')).toHaveAttribute('data-finish','wide')
})

import {SequenceChoices} from '../../src/ui/screens/matchday/SequenceChoices'
it('首个适用回合提醒守约时点，选其他招式尚可撤回',()=>{
  const m:KeyMoment={...academyTrial(2,'ice',false),id:'km:read:carry:lanes:craft:tempo:2',plan:'solo',minute:67}
  render(<SequenceChoices moment={m} acting={false} practice choose={vi.fn()}/>)
  const prompt=()=>screen.getByLabelText('本次战术约定')
  expect(prompt()).toHaveTextContent(/67′.*第一脚.*虚晃变向/)
  fireEvent.click(screen.getByRole('button',{name:/迎球远射/}))
  expect(prompt()).toHaveTextContent('出脚后记为换招')
  fireEvent.click(screen.getByRole('button',{name:/换招 ·/}))
  fireEvent.click(screen.getByRole('button',{name:/带球突破/}))
  expect(prompt()).toHaveTextContent('符合约定')
})


import {AerialRead} from '../../src/ui/screens/matchday/AerialRead'
it('职业赛争顶手操定格只可向前，主动开辅助再回拨',()=>{
  const m:KeyMoment={...academyTrial(2,'ice',false),id:'km:air:attack:lanes:craft:tempo:wing:22',kind:'headerDuel'}
  render(<AerialRead moment={m} id="seq:1:shoot" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button',{name:'定格读球'}))
  expect(screen.queryByLabelText('调整触球时机')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'辅助回看'}))
  expect(screen.getByLabelText('调整触球时机')).toBeVisible()
})
