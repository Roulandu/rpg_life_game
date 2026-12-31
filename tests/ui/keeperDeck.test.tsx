import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent,within} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {GloveSave} from '../../src/ui/screens/matchday/GloveSave'

function keeper(path:string):KeyMoment{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:'+path+':retry:craft:tempo:readback:cinema:livefoot:8'}
  m.duel!.field!.role='GK'
  return m
}
it.each(['close','rush','cross'])('%s 暂停和恢复位置独立，辅助不得替换回到实战的按键',path=>{
  const submit=vi.fn()
  render(<KeeperRead moment={keeper(path)} id="seq:1:block" awake={false} submit={submit}/>)
  const rack=screen.getByLabelText('门将时间控制')
  fireEvent.click(within(rack).getByText('定格读球'))
  fireEvent.click(screen.getByText(path==='close'?'预选左侧':'左移'))
  expect(within(rack).queryByText(/自动把握时机/)).toBeNull()
  const resume=within(rack).getByText(/恢复实时/)
  expect(resume.compareDocumentPosition(screen.getByText(/自动把握时机 · 左/)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(resume)
  expect(submit).not.toHaveBeenCalled()
  expect(within(rack).getByText('定格读球')).toBeVisible()
})
it('四角扑救沿用左列、右列，并允许定格读球后恢复',()=>{
  const submit=vi.fn()
  render(<GloveSave moment={keeper('close:glove')} id="kick:1:block" submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.getByText('左上角')).toBeDisabled()
  fireEvent.click(screen.getByText(/恢复实时/))
  fireEvent.click(screen.getByText('左下角'))
  expect(submit.mock.calls[0][0]).toMatch(/@22,76,65,\d+,62/)
})


it('门线四角也可以定格预选，并由原键亲自扑出',()=>{
  const submit=vi.fn()
  render(<GloveSave moment={keeper('close:glove')} id="kick:1:block" submit={submit}/>)
  const key=screen.getByText('右下角')
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByRole('button',{name:'预选右下角'}))
  expect(key).toBeDisabled()
  fireEvent.click(screen.getByText(/恢复实时/))
  expect(submit).not.toHaveBeenCalled()
  expect(screen.getByText('现在扑右下角')).toBe(key)
  fireEvent.click(key)
  expect(submit).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/@78,76,65,\d+,62/))
})
