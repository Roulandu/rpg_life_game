import {it,expect} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {FilmPayoff} from '../../src/ui/screens/matchday/FilmPayoff'
import {academyTrial,type KeyMoment,controlWindow} from '../../src/domain'

const m:KeyMoment={...academyTrial(1,'shield',true),kind:'duel',id:'km:defense:retry:chase:livefoot:craft:tempo:cinema:readback:baitR:55',directed:true}
const block='seq:1:block'
const t=controlWindow(m,block).timing
function duel(side:number,time:number,success:boolean,directed=true):KeyMoment{
  const id=block+'@'+side+',57,65,'+time+',51'
  return {...m,directed,sequence:[id],outcome:{optionId:id,success,goal:false,assist:false,ratingDelta:.1,coachDelta:0,moraleDelta:0,textZh:''}}
}
it('识破右晃左切时可以切换到第一步对照真实选边',()=>{
  render(<FilmPayoff moment={duel(30,t,true)}/>)
  const panel=screen.getByLabelText('对手那一招')
  expect(panel).toHaveTextContent('识破了')
  expect(panel).toHaveTextContent('我封左路')
  fireEvent.click(screen.getByText('看第一步'))
  expect(panel).toHaveTextContent('佯攻右侧')
  fireEvent.click(screen.getByText('看第二步'))
  expect(panel).toHaveTextContent('切向左侧')
})
it('追随假方向和出脚过早分开反馈，自动处理不揣测操作',()=>{
  const v=render(<FilmPayoff moment={duel(70,t,false)}/>)
  expect(screen.getByLabelText('对手那一招')).toHaveTextContent('跟了第一步')
  v.rerender(<FilmPayoff moment={duel(30,0,false)}/>)
  expect(screen.getByLabelText('对手那一招')).toHaveTextContent('方向对了，出脚早了')
  v.rerender(<FilmPayoff moment={duel(30,t,true,false)}/>)
  expect(screen.queryByLabelText('对手那一招')).toBeNull()
})
