import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { academyTrial, type KeyMoment } from '../../src/domain'
import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'
import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'

afterEach(cleanup)
it('大脚可以调整力度，控球短传需要观察后卫封堵', () => {
  const moment: KeyMoment = {...academyTrial(1,'shield',true),kind:'clearance',id:'km:lanes:exit:1'}
  const submit = vi.fn()
  const props = {moment,submit,awake:false}
  const view = render(<DuelPitch {...props} option={{...moment.options[0],id:'kick:1:hoof'}}/>)
  fireEvent.change(screen.getByLabelText('解围力度'), {target:{value:'85'}})
  fireEvent.click(screen.getByRole('button',{name:'长传左路'}))
  expect(submit).toHaveBeenCalledWith('kick:1:hoof@24,20,85,50,50')
  view.rerender(<DuelPitch {...props} option={{...moment.options[0],id:'kick:1:calm'}}/>)
  expect(screen.getByLabelText('观察封堵与接应')).toBeVisible()
})

it('单刀扑救失败的提示只讲趟球与封堵', () => {
  const moment: KeyMoment = {...academyTrial(1,'shield',true),kind:'save',id:'km:defense:rush:retry:lanes:1'}
  moment.duel!.field!.role = 'GK'
  moment.sequence = ['seq:1:block@30,57,65,100,50']
  render(<DuelReplay moment={moment}/>)
  expect(screen.getByText(/趟球/)).toBeVisible()
  expect(screen.queryByText(/支撑脚|摆腿/)).toBeNull()
})
it('踢出边线横划避开前锋，回放展示边线真实落点',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'clearance',id:'km:lanes:exit:craft:tempo:2'}
  m.options=[{...m.options[0],id:'touchline'}]
  const submit=vi.fn()
  render(<DuelPitch moment={m} option={{...m.options[0],id:'kick:1:touchline'}} awake={false} submit={submit}/>)
  expect(screen.queryByLabelText('解围力度')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'踢向左边线'}))
  const input=submit.mock.calls[0][0].replace('kick:1:','')
  expect(input).toMatch(/^touchline@6,36,/)
  cleanup()
  Object.assign(m,{outcome:{optionId:input,success:true}})
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('边线解围回放')).toBeVisible()
})
