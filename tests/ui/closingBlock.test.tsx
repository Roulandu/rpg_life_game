import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {impact} from '../../src/ui/screens/matchday/ShotImpact'
import {academyTrial} from '../../src/domain'

const moment={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:readback:cinema:studyL:turn:56:chase:'}
it.each([39,61])('晚射被封，球在球门前打到防守人再弹回 %i',x=>{
  const id='kick:1:curl@'+x+',12,65,96,50'
  render(<StrikeReplay moment={moment} id={id} success={false}/>)
  expect(screen.getByLabelText('防守人伸腿封堵')).toBeVisible()
  expect(screen.getByText('封堵 · 球被挡回')).toBeVisible()
  const contact=impact(moment,id,false,.82)
  const after=impact(moment,id,false,1)
  expect(contact.y).toBeGreaterThan(162)
  expect(after.y).toBeGreaterThan(contact.y+26)
  expect(after.catchAt).toBeUndefined()
})
it('太早没踢准时不画出不存在的封堵者',()=>{
  render(<StrikeReplay moment={moment} id="kick:1:curl@39,12,65,6,50" success={false}/>)
  expect(screen.queryByLabelText('防守人伸腿封堵')).toBeNull()
  expect(screen.getByText('没踢准 · 球擦偏')).toBeVisible()
})
