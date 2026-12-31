import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {DefenseLedger} from '../../src/ui/screens/matchday/DefenseLedger'

it('门将多球防守回顾标明首防、出球及补救的计分方式',()=>{
  const moments=[12,23,67,88].map(minute=>{
    const m:KeyMoment={...academyTrial(1,'ice',true),kind:'save',minute,id:'km:defense:close:line:'+minute,sequence:undefined,
      outcome:{optionId:'position',success:minute<60,assist:false,goal:false,coachDelta:0,moraleDelta:0,ratingDelta:.8,textZh:''}}
    m.duel!.field!.role='GK'
    return m
  })
  render(<DefenseLedger moments={moments}/>)
  expect(screen.getByLabelText('防守与出球')).toHaveTextContent(/首防.*补救.*出球/)
  expect(screen.getByLabelText('防守与出球')).not.toHaveTextContent('+0.8')
})
