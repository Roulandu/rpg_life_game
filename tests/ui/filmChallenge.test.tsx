import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {OpponentRead} from '../../src/ui/screens/matchday/OpponentRead'

function replay(){
  const {world,report}=playToKeyMoments()
  world.players[world.playerId].position='CM'
  const m=report.keyMoments![0]
  const id='seq:1:block@70,57,65,60,51'
  Object.assign(m,{minute:82,kind:'duel',directed:true,sequence:[id],outcome:{optionId:id}})
  Object.assign(report,{userPlayed:true,status:'final',keyMoments:[m]})
  return world
}
it('录像预告可以实地拆招，猜错能重来且不改上一场',()=>{
  const world=replay()
  const before=JSON.stringify(world.lastMatch)
  render(<OpponentRead world={world}/>)
  fireEvent.click(screen.getByText(/我该怎么破/))
  fireEvent.click(screen.getByText('试着防这一球'))
  expect(screen.getByLabelText('录像里的假动作')).toHaveTextContent('佯攻右侧')
  fireEvent.click(screen.getByText('封住右路'))
  expect(screen.getByLabelText('拆招结果')).toHaveTextContent('被第一步骗了')
  fireEvent.click(screen.getByText('再防一次'))
  fireEvent.click(screen.getByText('封住左路'))
  expect(screen.getByLabelText('拆招结果')).toHaveTextContent('读对了方向')
  expect(JSON.stringify(world.lastMatch)).toBe(before)
})
it('受伤或没有亲自操作时不虚构录像训练',()=>{
  const w=replay()
  w.lastMatch!.keyMoments![0].directed=false
  render(<OpponentRead world={w}/>)
  expect(screen.queryByLabelText('对手的录像室')).toBeNull()
})
