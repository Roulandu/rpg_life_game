import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,act} from '@testing-library/react'
import {academyTrial,parseTouch} from '../../src/domain'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'

afterEach(()=>vi.unstubAllGlobals())
function live(){
  let run:FrameRequestCallback=()=>{}
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>{run=fn;return 1})
  const moment={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:readback:cinema:studyL:turn:56:chase:'}
  const submit=vi.fn()
  render(<ShotRead moment={moment} id="seq:2:shoot" submit={submit} awake={false}/>)
  act(()=>run(0))
  act(()=>run(2880))
  return {submit,advance:()=>act(()=>run(4352))}
}

it('选择一触射门后，按下到抬手门将换向仍取按下的时机',()=>{
  const {submit,advance}=live()
  fireEvent.click(screen.getByText('一触射门'))
  const b=screen.getByText('左角')
  fireEvent.pointerDown(b)
  advance()
  fireEvent.click(b)
  expect(submit).toHaveBeenCalledOnce()
  expect(parseTouch(submit.mock.calls[0][0])?.timing).toBe(90)
  expect(screen.queryByText('确认射门')).toBeNull()
})

it('确认键同步显示门将姿态与时机，按下锁住这一帧，取消后继续',()=>{
  const {submit,advance}=live()
  fireEvent.click(screen.getByText('右角'))
  const b=screen.getByRole('button',{name:/确认射门/})
  expect(b).toHaveTextContent(/右.*90/)
  fireEvent.pointerDown(b)
  advance()
  expect(b).toHaveTextContent(/右.*90/)
  fireEvent.pointerCancel(b)
  expect(b).toHaveTextContent(/居中.*3/)
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(b)
  expect(parseTouch(submit.mock.calls[0][0])?.timing).toBe(3)
})


it('瞄准门将正在扑向的一侧，场内提示不催促出脚',()=>{
  live()
  fireEvent.click(screen.getByText('右角'))
  expect(screen.getByLabelText('场内出脚时机')).toHaveTextContent('门将靠近')
})
it('切换一触后明确区分点击角度和点击门框',()=>{
  live()
  fireEvent.click(screen.getByText('一触射门'))
  expect(screen.getByText('点门框预瞄，角度键直接踢。')).toBeVisible()
})


it('确认键内的实时范围与场内时机条一致，按住不会跳帧',()=>{
  const {advance}=live()
  fireEvent.click(screen.getByText('右角'))
  const button=screen.getByRole('button',{name:/确认射门/})
  const dial=screen.getByLabelText('确认键时机条')
  expect(button).toContainElement(dial)
  expect(dial.dataset.window).toBe(screen.getByLabelText('场内出脚时机').dataset.window)
  fireEvent.pointerDown(button)
  advance()
  expect(dial).toHaveAttribute('data-beat','90')
  fireEvent.pointerCancel(button)
  expect(dial).toHaveAttribute('data-beat','3')
})
