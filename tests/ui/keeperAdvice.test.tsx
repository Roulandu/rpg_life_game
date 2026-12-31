import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {academyTrial,keeperPose,manualChoice} from '../../src/domain'

const moment={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:readback:cinema:56:chase:'}
const key='kick:1:curl'
it('力量合适却被居中门将封住时，只改时机给出真实可复算的示范',()=>{
  const x=keeperPose(moment,28).direction<0?61:39
  const id=key+'@'+x+',12,68,36,50'
  const base={...moment.options[0],id:key}
  expect(manualChoice(moment,base,id,false)?.successChance).toBe(0)
  render(<StrikeReplay moment={moment} id={id} success={false}/>)
  const tip=screen.getByLabelText('射门改法')
  expect(tip).toHaveTextContent(/晚.*格/)
  const example=tip.getAttribute('data-example')!
  expect(example).toContain('@'+x+',12,68,')
  expect(manualChoice(moment,base,example,false)?.successChance).toBe(1)
  fireEvent.click(screen.getByText('看改法'))
  expect(screen.getByText('模拟 · 不计比分')).toBeVisible()
  expect(screen.getByLabelText('球网受力')).toBeVisible()
  fireEvent.click(screen.getByText('看原球'))
  expect(screen.getByLabelText('手套触球')).toBeVisible()
})
it('进球后没有多余的改法提示',()=>{
  render(<StrikeReplay moment={moment} id="kick:1:curl@39,12,68,62,50" success/>)
  expect(screen.queryByLabelText('射门改法')).toBeNull()
})
