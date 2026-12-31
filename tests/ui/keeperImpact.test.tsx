import {afterEach,it,expect,vi} from 'vitest'
import {render,cleanup,screen,fireEvent} from '@testing-library/react'
import {academyTrial,controlWindow,touchTarget,type KeyMoment} from '../../src/domain'
import {DuelReplay} from '../../src/ui/screens/matchday/DuelReplay'
import {ShotRead} from '../../src/ui/screens/matchday/ShotRead'

afterEach(cleanup)
it('协防回放展示搭档封角、门将触球动作和实际方向',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),id:'km:defense:close:retry:lanes:craft:rushline:2',kind:'save',plan:'link'}
  m.duel!.field!.role='GK'
  const id='seq:1:link'
  m.sequence=[id+'@'+touchTarget(m,id).x+',57,65,'+controlWindow(m,id).timing+',51']
  render(<DuelReplay moment={m}/>)
  expect(screen.getByLabelText('搭档封近角')).toBeVisible()
  expect(screen.getByLabelText('手套触球')).toBeVisible()
})
it('普通射门先读重心，辅助才提示角度，挑射可看出击距离',()=>{
  const m:KeyMoment={...academyTrial(1,'ice',false),id:'km:read:carry:lanes:craft:rushline:1',kind:'oneOnOne'}
  const {rerender}=render(<ShotRead moment={m} id="kick:1:shoot" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button',{name:'定格瞄准'}))
  fireEvent.change(screen.getByLabelText('出脚时机'),{target:{value:90}})
  expect(screen.getByText(/现在出脚 · 打/)).toBeVisible()
  rerender(<ShotRead key="chip" moment={m} id="kick:1:lob" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('门将出击深度')).toBeVisible()
  expect(screen.getByText(/挑射吊门/)).toBeVisible()
})
it('新回合手操定格只看动作，明确开启辅助才提示射门方向',()=>{
  const m:KeyMoment={...academyTrial(1,'ice',false),id:'km:read:carry:lanes:craft:rushline:tempo:finish:wing:1',kind:'oneOnOne'}
  render(<ShotRead moment={m} id="kick:1:shoot" awake={false} submit={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button',{name:'定格瞄准'}))
  fireEvent.change(screen.getByLabelText('出脚时机'),{target:{value:90}})
  expect(screen.queryByText(/现在出脚 · 打/)).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'辅助提示'}))
  expect(screen.getByText(/现在出脚 · 打/)).toBeVisible()
})
