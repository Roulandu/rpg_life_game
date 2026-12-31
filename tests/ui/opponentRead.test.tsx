import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {OpponentRead} from '../../src/ui/screens/matchday/OpponentRead'

it('赛后预告引用真实手操分钟和球路，受伤与自动比赛不编造对决',()=>{
  const {world,report}=playToKeyMoments()
  const m=report.keyMoments![0]
  Object.assign(m,{minute:78,kind:'throughBall',directed:true,sequence:['seq:1:split@76,42,58,42,50'],outcome:{optionId:'seq:1:split@76,42,58,42,50'}})
  Object.assign(report,{userPlayed:true,status:'final',keyMoments:[m]})
  const v=render(<OpponentRead world={world}/>)
  expect(screen.getByLabelText('对手的录像室')).toHaveTextContent('78′')
  expect(screen.getByLabelText('对手的录像室')).toHaveTextContent('右路')
  m.directed=false
  v.rerender(<OpponentRead world={world}/>)
  expect(screen.queryByLabelText('对手的录像室')).toBeNull()
})
