import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {ClosingStory} from '../../src/ui/screens/matchday/ClosingStory'
import {MomentList} from '../../src/ui/screens/matchday/MomentList'
import {playToKeyMoments} from '../fixtures/matchday'
import {academyTrial,type KeyMoment} from '../../src/domain'

it('74 分钟长射机会中实际虚晃被断再反抢，回看和关键回合必须记真实过程',()=>{
  const {report}=playToKeyMoments()
  const m:KeyMoment={...academyTrial(1,'burst',true),kind:'longShot',minute:74,directed:true,titleZh:'禁区外的远射',
    id:'km:read:carry:craft:wing:readback:cinema:74:chase:',sequence:['seq:1:dribble@22,31,65,54,20','seq:2:press@70,57,65,87,51']}
  m.outcome={success:false,optionId:m.sequence![1],textZh:'没有追回来。',goal:false,assist:false,ratingDelta:0,moraleDelta:0,coachDelta:0}
  report.keyMoments=[m]
  render(<><ClosingStory match={report}/><MomentList moments={[m]}/></>)
  expect(screen.getAllByText(/74.*虚晃.*反抢/)).toHaveLength(2)
  expect(m.titleZh).toBe('禁区外的远射')
})
it('旧档没有序列保留原标题',()=>{
  const m={...academyTrial(2,'shield',false),titleZh:'后场出球',sequence:undefined}
  render(<MomentList moments={[m]}/>)
  expect(screen.getByText(/后场出球/)).toBeVisible()
})
