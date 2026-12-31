import {it,expect} from 'vitest'
import {render} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {CutIn} from '../../src/ui/screens/matchday/CutIn'

it('约定先于远射标题，失球反抢时切换到当前行动',()=>{
  const moment:KeyMoment={...academyTrial(0,'burst',false),titleZh:'禁区外的远射',plan:'link'}
  const v=render(<CutIn moment={moment}/>)
  expect(v.container.querySelector('strong')).toHaveTextContent('斜线接应')
  v.rerender(<CutIn moment={{...moment,sequence:['seq:1:dribble@1,1']}}/>)
  expect(v.container.querySelector('strong')).toHaveTextContent('反抢')
})
