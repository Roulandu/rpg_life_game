import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { afterEach,it,expect,vi } from 'vitest'
import { academyTrial,type KeyMoment } from '../../src/domain'
import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'
import { DuelReplay } from '../../src/ui/screens/matchday/DuelReplay'

afterEach(cleanup)
it('虚晃可撤回，换脚后拖向另一侧，回放保留实际方向',()=>{
  const moment:KeyMoment={...academyTrial(2,'burst',false),kind:'bigChance',id:'km:read:carry:lanes:craft:2',sequence:[],plan:'solo'}
  const submit=vi.fn()
  render(<DuelPitch option={{...moment.options[0],id:'seq:1:solo'}} moment={moment} awake={false} submit={submit}/>)
  const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
  click('向左虚晃')
  expect(submit).not.toHaveBeenCalled()
  click('收脚重来')
  click('向右虚晃')
  click('向左切入')
  const sent=submit.mock.calls[0][0]
  expect(sent).toMatch(/^seq:1:solo@22,31,65,\d+,80$/)
  cleanup()
  render(<DuelReplay moment={{...moment,sequence:[sent]}}/>)
  expect(screen.getByLabelText('变向回放')).toHaveTextContent(/右晃.*左切/)
})
