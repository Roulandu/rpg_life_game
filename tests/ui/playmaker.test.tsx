import {expect,it,vi,afterEach} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {academyTrial,passReceiver,displayName} from '../../src/domain'
import {useGameStore} from '../../src/store'
import {PassRead,PassReplay} from '../../src/ui/screens/matchday/PassRead'
import {KeeperThrow} from '../../src/ui/screens/matchday/KeeperOutlet'
import {playToKeyMoments} from '../fixtures/matchday'
const m={...academyTrial(3,'vision',false),id:'km:read:lanes:craft:wing:rushline:readback:cinema:2'}
const id='seq:1:split'
afterEach(()=>useGameStore.setState({world:null}))
it('两个接应点能识别实际球员和号码',()=>{
  const {world:w,report:r}=playToKeyMoments()
  useGameStore.setState({world:w})
  render(<PassRead moment={m} id={id} submit={vi.fn()} awake={false}/>)
  for(const right of [false,true]){
    const p=passReceiver(r,r.homeId===w.clubId?'home':'away',w.office?.pitch?.partner,right)!
    expect(screen.getByLabelText(right?'右路接应人':'左路接应人')).toHaveTextContent(p.number+'号 '+displayName(p))
  }
})
it('键盘可选外旋强度，出脚和复盘保持同一弧线',()=>{
  const submit=vi.fn()
  const v=render(<PassRead moment={m} id={id} submit={submit} awake={false}/>)
  fireEvent.click(screen.getByText('弧线绕传'))
  fireEvent.change(screen.getByLabelText('绕传弧度'),{target:{value:'27'}})
  fireEvent.click(screen.getByText('送向左路'))
  const input=submit.mock.calls[0][0]
  expect(input).toMatch(/,23$/)
  v.rerender(<PassReplay moment={m} id={input}/>)
  expect(screen.getByLabelText('外旋球路')).toBeVisible()
})
it('手抛可直接点球场队友，保留按钮',()=>{
  const submit=vi.fn()
  render(<KeeperThrow moment={m} id="seq:2:throw" awake={false} submit={submit}/>)
  fireEvent.click(screen.getByLabelText('点选右翼接应'))
  expect(submit).toHaveBeenCalledWith(expect.stringMatching(/^seq:2:throw@76,42,48,/))
  expect(screen.getByText('抛向左翼')).toBeVisible()
})
