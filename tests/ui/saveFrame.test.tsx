import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {controlWindow,academyTrial,type KeyMoment} from '../../src/domain'
import {ReadTrace} from '../../src/ui/screens/matchday/ReadTrace'
import {ClaimReplay} from '../../src/ui/screens/matchday/ClaimReplay'

function saved(scene:string,gap:number){
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:'+scene+':retry:lanes:craft:tempo:livefoot:72'}
  m.duel!.field!.role='GK'
  const key='seq:1:block'
  const {timing,radius,run}=controlWindow(m,key)
  const beat=timing+Math.sign(gap)*(radius+3)+gap
  const input=key+'@'+(run==='左'?30:70)+',57,65,'+beat+',51'
  m.sequence=[input]
  return {m,input,beat}
}
it.each(['rush','close','cross'])('扑早一格可从出手瞬间换到最早有效帧 %s',scene=>{
  const {m,input,beat}=saved(scene,-1)
  const original=JSON.stringify(m)
  render(scene==='cross'?<ClaimReplay moment={m}/>:<ReadTrace moment={m} input={input}/>)
  expect(screen.getByText(/早了 1 格 · 看出手瞬间/)).toBeVisible()
  fireEvent.click(screen.getByText(/看出手瞬间/))
  const panel=screen.getByLabelText('出手画面对照')
  expect(panel).toHaveAttribute('data-beat',String(beat))
  fireEvent.click(screen.getByText('再等 1 格'))
  expect(panel).toHaveAttribute('data-beat',String(beat+1))
  expect(panel).toHaveTextContent('模拟')
  expect(JSON.stringify(m)).toBe(original)
})
it('晚两格和已经命中分开处理',()=>{
  const late=saved('close',2)
  const v=render(<ReadTrace moment={late.m} input={late.input}/>)
  expect(screen.getByText(/晚了 2 格 · 看出手瞬间/)).toBeVisible()
  const OK=saved('close',0)
  v.rerender(<ReadTrace moment={OK.m} input={OK.input}/>)
  expect(screen.queryByText(/看出手瞬间/)).toBeNull()
})
