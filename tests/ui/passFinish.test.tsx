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