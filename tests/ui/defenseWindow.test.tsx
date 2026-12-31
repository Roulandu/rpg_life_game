import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {PressTrap} from '../../src/ui/screens/matchday/PressTrap'
import {CutIn} from '../../src/ui/screens/matchday/CutIn'
import {readBeat} from '../../src/ui/screens/matchday/ReadWindow'

const m:KeyMoment={...academyTrial(2,'shield',true),kind:'save',id:'km:defense:close:retry:lanes:craft:tempo:wing:readback:cinema:2'}
it('接近触球时自动放慢，时间单调并可完整经过出手区间',()=>{
  const times=Array.from({length:180},(_,i)=>readBeat(i,60,10))
  expect(times[0]).toBe(0)
  expect(times.at(-1)).toBe(100)
  expect(times.filter(x=>x>=50 && x<=70).length).toBeGreaterThan(37)
  expect(times).toEqual([...times].sort((a,b)=>a-b))
})
it('门将实战定格立即看见当前与目标区间，附调时说明',()=>{
  render(<KeeperRead moment={m} id="seq:1:block" submit={vi.fn()} awake={false}/>)
  expect(screen.getByLabelText('扑救区间')).toBeVisible()
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.getByText(/拖动滑杆/)).toBeVisible()
  fireEvent.click(screen.getByText('辅助调时'))
  expect(screen.getByLabelText('调整触球时机')).toBeVisible()
})
it('双人包夹也显示与演练一致的出脚提示',()=>{
  render(<PressTrap moment={{...m,kind:'duel'}} id="seq:1:link" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('出脚区间')).toBeVisible()
})
it('第一扑成功随后手抛丢失，标题和漫画均承认防守',()=>{
  const moment:KeyMoment={...m,roll:0,sequence:['seq:1:block','seq:2:throw@50,42,58,66,50'],
    outcome:{success:false,goal:false,assist:false,optionId:'seq:2:throw',textZh:'被断',ratingDelta:-.2,moraleDelta:0,coachDelta:0}}
  moment.duel!.field!.role='GK'
  render(<CutIn moment={moment}/>)
  expect(screen.getByText('扑救成功 · 出球被断')).toBeVisible()
  expect(screen.getByLabelText('漫画特写')).toHaveAttribute('data-scene','gloves')
})


it('真机帧间隔为小数时提交的时机仍是可还原的整数',()=>{
  expect(readBeat(13.216,46,15)).toBe(13)
  expect(Number.isInteger(readBeat(52.42,46,15))).toBe(true)
})
