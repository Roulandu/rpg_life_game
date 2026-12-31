import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {DefenseLedger} from '../../src/ui/screens/matchday/DefenseLedger'
import {TargetShot} from '../../src/ui/screens/matchday/TargetShot'
import {academyTrial,type KeyMoment,controlWindow} from '../../src/domain'
const m:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:rush:retry:lanes:tempo:livefoot:onframe:45'}
m.duel!.field!.role='GK'

function move(key:string,win:boolean){
  const {timing,run}=controlWindow(m,key)
  return key+'@'+((run==='左')===win?30:70)+',57,65,'+timing+',51'
}
it('出手前和第一次没扑到时，都交代丢球风险',()=>{
  const v=render(<TargetShot moment={m}/>)
  expect(screen.getByLabelText('射正威胁')).toHaveTextContent('对手射正')
  v.rerender(<TargetShot moment={{...m,sequence:[move('seq:1:block',false)]}}/>)
  expect(screen.getByLabelText('射正威胁')).toHaveTextContent('再扑一次')
  v.rerender(<TargetShot moment={{...m,sequence:[move('seq:1:block',true)]}}/>)
  expect(screen.getByLabelText('射正威胁')).toHaveTextContent('已经挡出')
})
it('二次扑救后快发失误，战报不能把补救也写成失败',()=>{
  const sequence=[move('seq:1:block',false),move('seq:2:press',true),'seq:3:launch@0,99,0,1,50']
  const outcome={optionId:sequence[2],success:false,goal:false,assist:false,ratingDelta:-.1,coachDelta:0,moraleDelta:0,textZh:''}
  render(<DefenseLedger moments={[{...m,sequence,outcome}]}/>)
  expect(screen.getByLabelText('防守与出球')).toHaveTextContent('失位后补救 1/1')
  expect(screen.getByLabelText('防守与出球')).toHaveTextContent('射正被挡出')
})
