import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {Dribble,DribbleReplay} from '../../src/ui/screens/matchday/Dribble'
import {academyTrial,type KeyMoment,sequenceView} from '../../src/domain'

const m:KeyMoment={...academyTrial(2,'burst',false),kind:'bigChance',id:'km:read:carry:lanes:craft:2',sequence:[],plan:'solo'}
it('虚晃后按住切入方向先看线路，可以收脚重选',()=>{
  const submit=vi.fn()
  render(<Dribble moment={m} id="seq:1:solo" submit={submit} awake={false}/>)
  fireEvent.click(screen.getByText('向右虚晃'))
  const b=screen.getByText('向左切入')
  fireEvent.pointerDown(b)
  expect(screen.getByLabelText('切入轨迹')).toHaveAttribute('data-lane','22')
  fireEvent.pointerCancel(b)
  expect(screen.queryByLabelText('切入轨迹')).toBeNull()
  expect(submit).not.toHaveBeenCalled()
})
it.each([true,false])('回放按真实球权绘制突破或拦截 %s',won=>{
  const ids=[22,50,78].flatMap(x=>[20,80].map(f=>'seq:1:solo@'+x+',31,65,50,'+f))
  const id=ids.find(s=>sequenceView({...m,sequence:[s]})?.last?.success===won)!
  expect(id).toBeTruthy()
  render(<DribbleReplay moment={{...m,sequence:[id]}} id={id}/>)
  expect(screen.getByLabelText(won?'趟过防线':'对手断下球')).toBeVisible()
  expect(screen.getByLabelText('变向回放').querySelector('[data-spin]')).toBeTruthy()
})
