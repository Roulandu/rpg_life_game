import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {KeeperScenarios} from '../../src/ui/screens/matchday/KeeperScenarios'
import {ReadTrace} from '../../src/ui/screens/matchday/ReadTrace'
import {academyTrial,type KeyMoment,controlWindow} from '../../src/domain'

const m:KeyMoment={...academyTrial(1,'ice',true),kind:'bigChance',id:'km:read:carry:craft:wing:readback:cinema:livefoot:56:chase:'}
it('进攻球员丢球反抢时脚边有合拢环',()=>{
  render(<KeeperRead moment={m} id="seq:2:press" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('触球时机环')).toBeVisible()
})
it('中场反抢失误也复盘真正的时机差',()=>{
  const id='seq:2:press@70,57,65,12,51'
  const moment={...m,sequence:['seq:1:dribble@22,31,65,50,20',id]}
  render(<ReadTrace moment={moment} input={id}/>)
  const mark=screen.getByLabelText('我的出脚和理想时机')
  expect(mark).toHaveTextContent('我 12')
  expect(mark).toHaveTextContent('最佳 '+controlWindow(m,'seq:2:press').timing)
})
it.each(['rush','cross'])('%s 正常来球在落点同步收缩并显示出击时机',scene=>{
  const moment:KeyMoment={...m,kind:'save',id:'km:defense:'+scene+':retry:craft:tempo:readback:cinema:livefoot:8'}
  const id='seq:1:block'
  const view=(phase:number)=><KeeperScenarios moment={moment} id={id} awake={false} submit={vi.fn()} phase={phase}/>
  const v=render(view(1))
  expect(screen.getByLabelText('触球时机环')).toHaveAttribute('data-ready','false')
  v.rerender(view(controlWindow(moment,id).timing))
  expect(screen.getByLabelText('触球时机环')).toHaveAttribute('data-ready','true')
  expect(screen.getByLabelText('出击区间')).toBeVisible()
})
