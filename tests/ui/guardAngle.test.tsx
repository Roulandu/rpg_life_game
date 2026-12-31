import {it,expect,vi} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {academyTrial,manualChoice,goalPlane,type KeyMoment} from '../../src/domain'
import {GloveSave,GloveReplay} from '../../src/ui/screens/matchday/GloveSave'

function sample(){
  const m:KeyMoment={...academyTrial(1,'ice',true),id:'km:defense:close:line:craft:tempo:glove:angle:curl:46',kind:'save'}
  m.duel!.field!.role='GK'
  return m
}

it.each([true,false])('选位先移步再扑高低，保留方向及动作 %s',correct=>{
  const m=sample(),submit=vi.fn(),p=goalPlane(m)
  const v=render(<GloveSave moment={m} id="position" submit={submit}/>)
  expect(screen.queryByText('左上角')).toBeNull()
  const goLeft=(p.x<50)===correct
  fireEvent.click(screen.getByText(goLeft?'封左柱':'封右柱'))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(p.y<50?'举手托高':'压低重心'))
  const id=submit.mock.calls[0][0]
  expect(manualChoice(m,{...m.options[0],id:'position'},id,false)?.successChance).toBe(Number(correct))
  v.rerender(<GloveReplay moment={m} id={id}/>)
  expect(screen.getByLabelText('手套与射门落点')).toHaveTextContent(goLeft?'左柱':'右柱')
})
it('反应扑救保留四角，第二次射门有可追踪的变线',()=>{
  const m=sample()
  render(<GloveSave moment={m} id="reflex" submit={vi.fn()}/>)
  expect(screen.getByText('左上角')).toBeVisible()
  expect(screen.getByLabelText('外旋变线')).toBeVisible()
})


it('门后镜头前景门将按门线深度绘制',()=>{
  render(<GloveSave moment={sample()} id="position" submit={vi.fn()}/>)
  const nearest=screen.getByLabelText(/本方 .*背面/)
  expect(nearest.getAttribute('transform')).toMatch(/ 278\) scale\(1\./)
})
