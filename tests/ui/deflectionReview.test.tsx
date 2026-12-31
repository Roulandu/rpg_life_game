import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {ReadTrace} from '../../src/ui/screens/matchday/ReadTrace'
import {academyTrial,controlWindow} from '../../src/domain'
it('回放标出脚尖封堵和对方角球',()=>{
  const m={...academyTrial(1,'shield',true),id:'km:defense:track:line:edge:craft:tempo:82'}
  const key='kick:1:block'
  const {run,timing,radius}=controlWindow(m,key)
  const input=key+'@'+(run==='左'?30:70)+',57,65,'+(timing+radius+6)+',51'
  m.outcome={optionId:input,success:true,goal:false,assist:false,ratingDelta:.1,coachDelta:0,moraleDelta:0,textZh:''}
  render(<ReadTrace moment={m} input={input}/>)
  expect(screen.getByLabelText('防守复盘')).toHaveTextContent('脚尖挡出 · 对方角球')
  expect(screen.getByLabelText('防守复盘')).not.toHaveTextContent('截住了对方的去路')
})
