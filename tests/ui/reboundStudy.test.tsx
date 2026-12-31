import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {OpponentRead} from '../../src/ui/screens/matchday/OpponentRead'
it('录像室点名补射，不再复用门将压角台词',()=>{
  const {report,world}=playToKeyMoments()
  const m=report.keyMoments![0]
  Object.assign(m,{kind:'throughBall',directed:true,minute:83,sequence:['seq:1:long@39,16,48,44,50','seq:2:rebound@39,16,76,67,50'],
    outcome:{optionId:'seq:2:rebound@39,16,76,67,50',goal:true,success:true}})
  Object.assign(report,{keyMoments:[m],status:'final'})
  render(<OpponentRead world={world}/>)
  expect(screen.getByLabelText('对手的录像室')).toHaveTextContent(/83′.*补射.*第二点/)
})
