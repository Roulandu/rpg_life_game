import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,controlWindow,type KeyMoment} from '../../src/domain'
import {CutIn} from '../../src/ui/screens/matchday/CutIn'

function scene(path:string,defense=false):KeyMoment{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:defense?'duel':'save',
    id:'km:defense:'+path+':craft:tempo:livefoot:76'}
  m.duel!.field!.role=defense?'DEF':'GK'
  return m
}
it.each([
  ['close:retry:onframe','近射压迫'],['rush:retry:onframe','单刀逼近'],['cross:retry','传中争夺']
])('门将场景 %s 只预告来球', (path,label)=>{
  render(<CutIn moment={scene(path)}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene',label)
})
function action(m:KeyMoment,key:string,win:boolean){
  const {run,timing}=controlWindow(m,key)
  return key+'@'+((run==='左')===win?30:70)+',57,65,'+timing+',51'
}
it('补救成功后快发被断，保留门线救险',()=>{
  const m=scene('rush:retry:lanes:onframe')
  m.sequence=[action(m,'seq:1:block',false)]
  const v=render(<CutIn moment={m}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','门前反弹')
  const optionId='seq:3:launch@0,99,0,1,50'
  m.sequence.push(action(m,'seq:2:press',true),optionId)
  m.outcome={optionId,success:false,goal:false,assist:false,ratingDelta:0,coachDelta:0,moraleDelta:0,textZh:''}
  v.rerender(<CutIn moment={{...m}}/>)
  expect(screen.getByText('补救成功 · 出球被断')).toBeVisible()
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','门线救险')
})
it('中卫最后一人封堵从回追到挡出底线',()=>{
  const m=scene('track:line:edge',true)
  const v=render(<CutIn moment={m}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','最后一人')
  const {run,timing,radius}=controlWindow(m,'kick:1:block')
  const optionId='kick:1:block@'+(run==='左'?30:70)+',57,65,'+(timing+radius+4)+',51'
  m.outcome={optionId,success:true,goal:false,assist:false,ratingDelta:0,coachDelta:0,moraleDelta:0,textZh:''}
  v.rerender(<CutIn moment={{...m}}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','脚尖解围')
  expect(screen.getByText('挡出底线 · 对方角球')).toBeVisible()
})
it('协防合围不展示门将扑救',()=>{
  render(<CutIn moment={{...scene('track:retry',true),plan:'link'}}/>)
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','两人合围')
})
