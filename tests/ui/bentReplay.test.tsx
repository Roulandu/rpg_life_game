import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {academyTrial,passLane} from '../../src/domain'
import {PassReplay} from '../../src/ui/screens/matchday/PassRead'
import {impact} from '../../src/ui/screens/matchday/ShotImpact'
it('绕传复盘解释外旋，避免把传入封锁侧误写为被断',()=>{
  const m={...academyTrial(2,'ice',false),id:'km:read:lanes:craft:cinema:44'}
  const side=passLane(m,'seq:1:split',20).side
  render(<PassReplay moment={m} id={'seq:1:split@'+[50+26*side,42,58,20,50+27*side]}/>)
  expect(screen.getByText(/弧线绕过防守/)).toBeVisible()
})
it('中卫封堵补射时不绘制手套触球',()=>{
  const m={...academyTrial(2,'ice',false),id:'km:read:lanes:craft:cinema:reboundL:44'}
  const result=impact(m,'seq:2:rebound@39,16,83,80,50',false,1)
  expect(result.label).toBe('回追封堵')
  expect(result.catchAt).toBeUndefined()
})

it('弧线出界后停在边线，不穿回接应者脚下',async()=>{
  const {route}=await import('../../src/ui/screens/matchday/CurvePass')
  const m={...academyTrial(2,'ice',false),id:'km:read:lanes:craft:cinema:44'}
  const path=route(m,24,4,-1)!
  expect(path.stop).toBeLessThan(.6)
  expect(250+(path.goal-250)*path.stop+path.shift(path.stop)).toBeCloseTo(0)
})
