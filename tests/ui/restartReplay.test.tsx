import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {DuelReplay} from '../../src/ui/screens/matchday/DuelReplay'
import {academyTrial,type KeyMoment} from '../../src/domain'

it.each(['layoff','cross','short'])('任意球 %s 线路的阻断点可以回看',id=>{
  const m:KeyMoment={...academyTrial(1,'ice',true),kind:'freeKick'}
  m.options=[{...m.options[0],id,goalOnSuccess:false}]
  m.outcome={optionId:id+'@25,42,51,47,50',textZh:'球被解围。',success:false,goal:false,assist:false,coachDelta:0,moraleDelta:0,ratingDelta:0}
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('任意球配合回放')).toHaveAttribute('data-route',id)
  expect(screen.getByLabelText('防守触球点')).toBeInTheDocument()
})
