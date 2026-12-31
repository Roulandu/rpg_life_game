import {expect,it,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'
import {DuelReplay} from '../../src/ui/screens/matchday/DuelReplay'
it('门线第一视角点选高低扑救，逐球回放保留手套位置',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:close:line:craft:tempo:glove:81',kind:'save'}
  m.duel!.field!.role='GK'
  const submit=vi.fn()
  const v=render(<DuelPitch moment={m} option={{...m.options[0],id:'kick:1:block'}} awake={false} submit={submit}/>)
  expect(screen.getByLabelText('门将第一视角')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'右上角'}))
  expect(submit.mock.calls[0][0]).toMatch(/^kick:1:block@78,24,65,\d+,62$/)
  const id=submit.mock.calls[0][0]
  m.options=[{...m.options[0],id:'reflex'}]
  Object.assign(m,{sequence:undefined,outcome:{success:false,optionId:id.replace('kick:1:block','reflex')}})
  v.rerender(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('手套与射门落点')).toHaveTextContent('右上')
})
