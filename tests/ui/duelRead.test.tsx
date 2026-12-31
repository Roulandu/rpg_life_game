import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {Keeper} from '../../src/ui/screens/matchday/DiveKeeper'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'

const m={...academyTrial(2,'ice',false),id:'km:read:lanes:craft:wing:readback:cinema:studyR:82'}
it('普通射门前只压重心，假射或出脚才倒地',()=>{
  const pose=(time?:number,fake=50)=><svg><Keeper m={m} beat={95} time={time} fake={fake}/></svg>
  const v=render(pose())
  expect(screen.getByLabelText('守门姿势')).toHaveAttribute('data-phase','lean')
  v.rerender(pose(.9))
  expect(screen.getByLabelText('守门姿势')).toHaveAttribute('data-phase','dive')
  v.rerender(pose(undefined,20))
  expect(screen.getByLabelText('守门姿势')).toHaveAttribute('data-phase','dive')
})
it('实战标记对手研究过的那次假动作，普通回合不显示',()=>{
  const g:KeyMoment={...m,kind:'save',id:'km:defense:close:lanes:craft:tempo:cinema:48:baitR:'}
  const v=render(<KeeperRead moment={g} id="seq:1:block" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('录像里的假动作')).toHaveTextContent('右')
  v.rerender(<KeeperRead moment={{...g,id:g.id.replace('baitR','')}} id="seq:1:block" awake={false} submit={vi.fn()}/>)
  expect(screen.queryByLabelText('录像里的假动作')).toBeNull()
})

import {playToKeyMoments} from '../fixtures/matchday'
import {OpponentRead} from '../../src/ui/screens/matchday/OpponentRead'
it('对手会提到门将拆穿上一场诱骗，不重复第一轮部署',()=>{
  const {world,report}=playToKeyMoments()
  const m=report.keyMoments![0]
  Object.assign(m,{minute:76,id:'km:defense:close:retry:lanes:craft:77:baitR:',kind:'save',directed:true,
    sequence:['seq:1:block@30,57,65,43,51'],outcome:{success:true,optionId:'seq:1:block@30,57,65,43,51'}})
  Object.assign(report,{userPlayed:true,status:'final',keyMoments:[m]})
  render(<OpponentRead world={world}/>)
  expect(screen.getByLabelText('对手的录像室')).toHaveTextContent(/76′.*识破.*右.*左/)
})
