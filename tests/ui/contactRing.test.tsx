import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { academyTrial, controlWindow, type KeyMoment } from '../../src/domain'
import { DuelPitch } from '../../src/ui/screens/matchday/DuelPitch'

afterEach(cleanup)
it.each(['duel','headerDuel'] as const)('时机标记跟球，定格后可调好再触球 %s',kind=>{
  const m: KeyMoment = { ...academyTrial(2,'shield',true), kind, id:'km:defense:retry:lanes:1' }
  m.duel!.field!.role = 'DEF'
  const option = {...m.options[0], id:'seq:1:block'}
  const submit = vi.fn()
  render(<DuelPitch moment={m} option={option} submit={submit} awake={false}/>)
  expect(screen.getByLabelText('触球时机环').closest('svg')).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'定格读球'}))
  const {timing} = controlWindow(m,option.id)
  fireEvent.change(screen.getByRole('slider'),{target:{value:String(timing)}})
  expect(screen.getByLabelText('触球时机环')).toHaveAttribute('data-ready','true')
  fireEvent.click(screen.getByRole('button',{name:/起跳 · 顶向左侧|封住左路/}))
  expect(submit.mock.calls[0][0].split(',')[3]).toBe(String(timing))
})
