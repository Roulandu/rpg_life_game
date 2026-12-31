import { afterEach, it, expect } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { academyTrial, type KeyMoment } from '../../src/domain'
import { CutIn } from '../../src/ui/screens/matchday/CutIn'

afterEach(cleanup)
it.each([['save','conceded'],['penalty','miss'],['duel','beaten']] as const)('失误分镜按事实区分 %s',(kind,frame)=>{
  const moment:KeyMoment={...academyTrial(2,'ice',false),kind,id:'km:defense:close:line:83',
    outcome:{goal:false,success:false,assist:false,textZh:'',optionId:'x',coachDelta:0,moraleDelta:0,ratingDelta:0}}
  render(<CutIn moment={moment}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene',frame)
})
