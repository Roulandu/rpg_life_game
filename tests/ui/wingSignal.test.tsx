import {it,vi,expect,afterEach} from 'vitest'
import {act,render,screen,fireEvent} from '@testing-library/react'
import {KeeperThrow} from '../../src/ui/screens/matchday/KeeperOutlet'
import {academyTrial,passLane} from '../../src/domain'

afterEach(()=>vi.restoreAllMocks())
it('手抛预选后跟着防守变向提醒，时间回绕后重新看线',()=>{
  let frame:FrameRequestCallback=()=>{}
  vi.spyOn(window,'requestAnimationFrame').mockImplementation(cb=>{frame=cb;return 1})
  const m={...academyTrial(2,'shield',true),id:'km:defense:close:cinema:livefoot:82',kind:'save' as const}
  const id='seq:2:throw'
  const submit=vi.fn()
  const open=passLane(m,id,0).open
  render(<KeeperThrow moment={m} id={id} awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('预选'+open+'翼'))
  fireEvent.click(screen.getByText(/恢复实时/))
  const btn=screen.getByRole('button',{name:/现在抛向/})
  expect(btn).toHaveTextContent('可接')
  const tick=(ms:number)=>act(()=>frame(ms))
  tick(0)
  tick(3100)
  expect(btn).toHaveTextContent('被封')
  tick(4300)
  expect(screen.getByText(/新一轮.*重新判断/)).toBeVisible()
  expect(btn).toHaveTextContent('可接')
  expect(submit).not.toHaveBeenCalled()
})
