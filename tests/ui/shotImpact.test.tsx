import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial} from '../../src/domain'
import {StrikeReplay,ShotRead} from '../../src/ui/screens/matchday/ShotRead'
import {swipePower} from '../../src/ui/screens/matchday/ShootConfirm'

const m={...academyTrial(2,'ice',false),id:'km:read:carry:lanes:craft:wing:readback:cinema:22'}

it('滑动蓄力用球场相对距离，轻点保留当前力度，长划更强',()=>{
  expect(swipePower(1,360,64)).toBe(64)
  expect(swipePower(120,360,64)).toBe(swipePower(240,720,64))
  expect(swipePower(240,360,64)).toBeGreaterThan(swipePower(120,360,64))
  expect(swipePower(560,360,64)).toBeLessThanOrEqual(100)
})

it.each([
  ['seq:2:shoot@39,16,78,90,50',true,'球网受力'],
  ['seq:2:shoot@49,16,78,20,50',false,'手套触球'],
  ['kick:1:curl@39,12,77,52,50',false,'飞越横梁'],
  ['seq:2:shoot@32,14,74,62,50',false,'偏出球门'],
] as const)('减弱动态回放根据结果标出 %s 的接触位置',(id,success,label)=>{
  render(<StrikeReplay moment={m} id={id} success={success}/>)
  expect(screen.getByLabelText(label)).toBeVisible()
  expect(screen.getByLabelText('门将视线')).toBeVisible()
  if(!success) expect(screen.queryByLabelText('球网受力')).toBeNull()
})
it('准备射门时显示起脚力量变化方法和门将关节',()=>{
  render(<ShotRead moment={m} id="seq:2:shoot" awake={false} submit={vi.fn()}/>)
  expect(screen.getByText(/滑得越远/)).toBeVisible()
  expect(screen.getByLabelText('门将视线').closest('svg')?.querySelectorAll('[data-glove]')).toHaveLength(2)
})
