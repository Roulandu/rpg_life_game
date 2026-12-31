import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,type KeyMoment,controlWindow} from '../../src/domain'
import {KeeperScenarios} from '../../src/ui/screens/matchday/KeeperScenarios'

it.each(['rush','cross'])('%s 实际来球到位时门将蹬地，提前时保持准备姿势',scene=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:'+scene+':retry:lanes:craft:tempo:livefoot:72'}
  m.duel!.field!.role='GK'
  const id='seq:1:block',target=controlWindow(m,id)
  const play=(phase:number)=><KeeperScenarios moment={m} awake={false} submit={vi.fn()} id={id} phase={phase}/>
  const v=render(play(1))
  expect(screen.queryByLabelText('门将蹬地')).toBeNull()
  v.rerender(play(target.timing))
  expect(screen.getByLabelText('门将蹬地')).toBeVisible()
  v.rerender(play(100))
  expect(screen.queryByLabelText('门将蹬地')).toBeNull()
})
