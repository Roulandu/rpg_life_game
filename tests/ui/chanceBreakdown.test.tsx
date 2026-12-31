import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {ChanceBreakdown} from '../../src/ui/screens/matchday/ChanceBreakdown'

it('机会明细按实际分钟分开队友射门与助攻，旧结算不篡改',()=>{
  const {report:r}=playToKeyMoments()
  const base=r.keyMoments![0]
  r.keyMoments=[66,77,88].map(minute=>({...base,id:'km:read:lanes:finish:wing:cinema:1',minute,kind:'bigChance',
    outcome:{optionId:'seq:2:square@76,42,58,45,50',success:true,goal:false,assist:minute===88,textZh:'',moraleDelta:0,ratingDelta:0,coachDelta:0}}))
  const v=render(<ChanceBreakdown match={r} role="创造机会 × 3"/>)
  expect(screen.getByLabelText('机会明细')).toHaveTextContent(/66′ 队友射门被扑.*77′ 队友射门被扑.*88′ 助攻/)
  v.rerender(<ChanceBreakdown match={r} role="创造机会 × 0"/>)
  expect(screen.queryByLabelText('机会明细')).toBeNull()
})
