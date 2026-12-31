import {it,expect} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import {StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {impact} from '../../src/ui/screens/matchday/ShotImpact'
import {academyTrial} from '../../src/domain'

const m={...academyTrial(1,'ice',true),id:'km:read:carry:craft:wing:readback:cinema:studyL:turn:56:chase:'}
it('外旋虚线经过真实半程落点，可以来回拖看射门和触网',()=>{
  const id='kick:1:curl@39,12,65,61,50'
  render(<StrikeReplay moment={m} id={id} success/>)
  const expected=impact(m,id,true,.41)
  const scrub=screen.getByLabelText('回看射门轨迹')
  fireEvent.change(scrub,{target:{value:41}})
  expect(screen.getByLabelText('实际飞行轨迹').getAttribute('points')).toContain(expected.x.toFixed(1)+','+expected.y.toFixed(1))
  expect(screen.queryByLabelText('球网受力')).toBeNull()
  fireEvent.change(scrub,{target:{value:100}})
  expect(screen.getByLabelText('球网受力')).toBeVisible()
})

it('标出横梁上方瞄点，不在草地上绘制不存在的封堵',()=>{
  const result=impact(m,'kick:1:curl@41,0,68,4,50',false,1)
  expect(result.label).toBe('飞越横梁')
  expect(result.ty).toBeLessThan(34)
  expect(result.catchAt).toBeUndefined()
})
