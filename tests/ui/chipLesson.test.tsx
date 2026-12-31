import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,manualChoice,parseTouch} from '../../src/domain'
import {StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'

const moment={...academyTrial(2,'ice',false),id:'km:read:penalty:wing:cinema:chase:4'}
it.each(['panenka','lob'])('%s 在原力度和落点有解时给出真实可进的出脚时刻',key=>{
  const id='kick:1:'+key
  const original=id+'@50,12,56,4,50'
  render(<StrikeReplay moment={moment} id={original} success={false}/>)
  const hint=screen.getByLabelText('射门改法')
  const example=hint.getAttribute('data-example')!
  expect(parseTouch(example)).toMatchObject({x:50,y:12,power:56,curve:50})
  expect(manualChoice(moment,{...moment.options[0],id},example,false)?.successChance).toBe(1)
  fireEvent.click(screen.getByText('看改法'))
  expect(screen.getByLabelText('球网受力')).toBeVisible()
})
it('瞄出球门时不编造只改时机就能进球',()=>{
  render(<StrikeReplay moment={moment} id="kick:1:panenka@12,15,52,3,50" success={false}/>)
  expect(screen.queryByLabelText('射门改法')).toBeNull()
})
