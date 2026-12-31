import {afterEach,it,expect,vi} from 'vitest'
import {render,screen,cleanup,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'

afterEach(cleanup)
it.each([['link','双人包夹'],['slide','滑铲截球']] as const)('中卫 %s 有独立画面和动作', (action,label)=>{
  const m: KeyMoment={...academyTrial(1,'shield',true),kind:'duel',id:'km:defense:retry:lanes:craft:23'}
  m.duel!.field!.role='DEF'
  const submit=vi.fn()
  render(<DuelPitch moment={m} option={{...m.options[0],id:'seq:1:'+action,labelZh:action==='slide'?'滑铲':'协防包夹'}} awake={false} submit={submit}/>)
  expect(screen.getByRole('img',{name:label})).toBeVisible()
  expect(screen.queryByText(/调整触球时机/)).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:action==='link'?'向左合围':'铲向左侧'}))
  expect(submit.mock.calls[0][0]).toContain('seq:1:'+action+'@30,57,65,')
})
