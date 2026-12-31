import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,parseTouch} from '../../src/domain'
import {StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'

const m={...academyTrial(2,'ice',false),id:'km:read:penalty:wing:cinema:chase:4'}
const input='kick:1:panenka@50,16,52,5,50'
it('自己逐格观察门将，试踢选定时机后仍能回到原球',()=>{
  const before=JSON.stringify(m)
  render(<StrikeReplay moment={m} id={input} success={false}/>)
  const click=(s:string)=>fireEvent.click(screen.getByText(s))
  click('只改出脚时机')
  const slider=screen.getByLabelText('模拟出脚时机')
  expect(slider).toHaveValue('5')
  fireEvent.change(slider,{target:{value:95}})
  expect(screen.getByLabelText('勺子点球时机')).toHaveAttribute('data-open','true')
  click('按这一格试踢')
  const result=screen.getByLabelText('逐格试踢结果')
  expect(parseTouch(result.getAttribute('data-input')!)).toMatchObject({x:50,y:16,power:52,timing:95,curve:50})
  expect(screen.getByLabelText('球网受力')).toBeVisible()
  click('换个时机')
  fireEvent.change(screen.getByLabelText('模拟出脚时机'),{target:{value:7}})
  click('按这一格试踢')
  expect(screen.getByLabelText('手套触球')).toBeVisible()
  click('看原球')
  expect(screen.getByLabelText('勺子点球时机')).toHaveTextContent('出脚第 5 格')
  expect(JSON.stringify(m)).toBe(before)
})
it('进球无需改时机',()=>{
  render(<StrikeReplay moment={m} id="kick:1:panenka@50,16,52,95,50" success/>)
  expect(screen.queryByText('只改出脚时机')).toBeNull()
})
