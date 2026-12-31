import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {pairedRunners} from '../fixtures/runners'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {useGameStore} from '../../src/store'
import {academyTrial,type KeyMoment} from '../../src/domain'

const initial=useGameStore.getState()
afterEach(()=>{vi.unstubAllGlobals();useGameStore.setState(initial,true)})
it('按换位后的球衣号码喊话，锁住落点时不再换人',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  const {w,r,side,a,b}=pairedRunners()
  r.lineups![side]=[{...a,number:7},{...b,number:19}]
  useGameStore.setState({world:w})
  const m:KeyMoment={...academyTrial(1,'ice',true),kind:'duel',id:'km:defense:lanes:finish:wing:cinema:markR:exchange:56',plan:'link'}
  render(<PassRead moment={m} id="seq:2:launch" awake={false} submit={vi.fn()}/>)
  const clock=screen.getByLabelText('观察跑位')
  fireEvent.change(clock,{target:{value:'8'}})
  expect(screen.getByLabelText('右路接应人')).toHaveTextContent('19号')
  fireEvent.change(clock,{target:{value:'88'}})
  expect(screen.getByLabelText('右路接应人')).toHaveTextContent('7号')
  expect(screen.getByLabelText('场上喊话')).toHaveTextContent('19 号被盯')
  fireEvent.pointerDown(screen.getByRole('button',{name:'送向右路'}))
  fireEvent.change(clock,{target:{value:'8'}})
  expect(screen.getByLabelText('右路接应人')).toHaveTextContent('7号')
})
