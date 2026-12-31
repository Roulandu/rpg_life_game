import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {ShotRead,StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial} from '../../src/domain'

const moment={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:cinema:studyL:turn:56:chase:'}
it('预瞄后球门内就能按住慢放并出脚，不必切走视线',()=>{
  const submit=vi.fn()
  render(<ShotRead moment={moment} id="kick:1:curl" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('左上角'))
  const b=screen.getByRole('button',{name:'球门前出脚'})
  expect(b).toHaveTextContent('按住慢放')
  fireEvent.pointerDown(b)
  expect(submit).not.toHaveBeenCalled()
  fireEvent.pointerUp(b)
  fireEvent.click(b)
  expect(submit).toHaveBeenCalledOnce()
  expect(submit.mock.calls[0][0]).toMatch(/@39,12,67,/)
})
it('失手回放可无限重练同一射门，回到正式记录仍是失手',()=>{
  const before=JSON.stringify(moment)
  render(<StrikeReplay moment={moment} id="kick:1:curl@39,12,69,12,50" success={false}/>)
  fireEvent.click(screen.getByText('重练这一脚'))
  expect(screen.getByText(/练习不改比分/)).toBeVisible()
  fireEvent.click(screen.getByText('右上角'))
  fireEvent.click(screen.getByText('确认射门'))
  expect(screen.getByLabelText('重练结果')).toHaveTextContent('练习')
  fireEvent.click(screen.getByText('再练一次'))
  expect(screen.getByLabelText('射门对决')).toBeVisible()
  fireEvent.click(screen.getByText('回到原球'))
  expect(screen.getByLabelText('错过出脚窗口')).toBeVisible()
  expect(JSON.stringify(moment)).toBe(before)
})
