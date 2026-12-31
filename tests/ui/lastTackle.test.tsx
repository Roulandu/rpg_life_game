import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {ReadTrace} from '../../src/ui/screens/matchday/ReadTrace'
import {academyTrial,controlWindow,type KeyMoment} from '../../src/domain'
it.each([[0,'截下皮球'],[6,'脚尖解围'],[9,'没能封住']] as const)('中卫最后一人根据实际时机呈现 %s', (delay,label)=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'duel',id:'km:defense:track:line:edge:craft:tempo:82'}
  m.duel!.field!.role='DEF'
  const key='kick:1:block'
  const {run,timing,radius}=controlWindow(m,key)
  const input=key+'@'+(run==='左'?30:70)+',57,65,'+(timing+radius+delay)+',51'
  m.outcome={optionId:input,success:delay<9,goal:false,assist:false,ratingDelta:.1,coachDelta:0,moraleDelta:0,textZh:''}
  render(<ReadTrace moment={m} input={input}/>)
  expect(screen.getByLabelText('最后一人回追')).toHaveAttribute('data-side',run)
  expect(screen.getByLabelText(label)).toBeVisible()
  expect(screen.queryByLabelText('手套触球')).toBeNull()
})
