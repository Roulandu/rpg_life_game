import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,passLane} from '../../src/domain'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {pairedRunners} from '../fixtures/runners'
import {useGameStore} from '../../src/store'

const initial=useGameStore.getState()
afterEach(()=>{vi.unstubAllGlobals();useGameStore.setState(initial,true)})
function setup(){
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  const {w}=pairedRunners()
  useGameStore.setState({world:w})
  const submit=vi.fn()
  const m={...academyTrial(1,'vision',true),plan:'link' as const,id:'km:read:lanes:finish:wing:readback:cinema:78',minute:78}
  const id='seq:2:square'
  render(<PassRead moment={m} id={id} awake={false} submit={submit}/>)
  return {submit,lane:passLane(m,id,0)}
}
it('点队友喊话时锁住这一刻防线，改动进度后仍按喊话时的球路出球',()=>{
  const {submit,lane}=setup()
  const bar=screen.getByLabelText('观察跑位')
  fireEvent.change(bar,{target:{value:0}})
  fireEvent.click(screen.getByRole('button',{name:'锁住队友喊话'}))
  fireEvent.change(bar,{target:{value:60}})
  fireEvent.click(screen.getByLabelText('送向'+lane.open+'路'))
  expect(submit.mock.calls[0][0]).toContain(',58,0,')
})

it('按住被封的线路后，头顶提前说明中卫封哪侧及改线方向',()=>{
  const {lane}=setup()
  fireEvent.change(screen.getByLabelText('观察跑位'),{target:{value:0}})
  fireEvent.pointerDown(screen.getByLabelText('送向'+lane.blocked+'路'))
  const alert=screen.getByLabelText('传球前读防线')
  expect(alert).toHaveTextContent('中卫封'+lane.blocked)
  expect(alert).toHaveTextContent('滑向'+lane.open)
})
