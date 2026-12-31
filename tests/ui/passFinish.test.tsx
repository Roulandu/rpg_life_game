import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,passLane} from '../../src/domain'
import {DuelReplay} from '../../src/ui/screens/matchday/DuelReplay'

it.each([.001,.999])('传球之后，接球队员射门和门将动作与结果一致 %s',roll=>{
  const m={...academyTrial(0,'vision',false),id:'km:read:lanes:craft:tempo:finish:77',roll}
  const x=passLane(m,'seq:1:split',50).side<0?76:24
  m.sequence=['seq:1:split@'+x+',42,58,50,50']
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('队友接球射门')).toHaveTextContent(roll>.5?'门将扑出':'队友破门')
})

import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {playToKeyMoments} from '../fixtures/matchday'
import {useGameStore} from '../../src/store'
import {passReceiver} from '../../src/domain'
it('右路接应、终结和记分只使用同一名在场队员',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const side=w.clubId===r.homeId?'home':'away'
  useGameStore.setState({world:w})
  const id='seq:1:split'
  const m={...academyTrial(0,'vision',false),id:'km:read:lanes:craft:tempo:finish:wing:17',roll:.001}
  const mate=passReceiver(r,side,undefined,true)!
  expect(mate.id).not.toBe(passReceiver(r,side)?.id)
  const v=render(<PassRead moment={m} id={id} awake={false} submit={()=>{}}/>)
  const right=screen.getByLabelText('右路接应')
  expect(right.querySelector('[aria-label^="本方"]')).toHaveAttribute('aria-label','本方 '+mate.number+' 号 · 背面')
  v.unmount()
  const beat=passLane(m,id,10).side<0?10:92
  m.sequence=[id+'@76,42,58,'+beat+',50']
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('队友接球射门')).toHaveTextContent(mate.number+' 号')
})
