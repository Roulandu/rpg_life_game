import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {ShotRead,StrikeReplay} from '../../src/ui/screens/matchday/ShotRead'
import {RetryDefense} from '../../src/ui/screens/matchday/RetryDefense'

it('外旋弧线瞄准前就显示出脚窗口，回放点明错过多少',()=>{
  const moment={...academyTrial(5,'ice',false),id:'km:read:carry:craft:wing:cinema:2'}
  const v=render(<ShotRead moment={moment} id="seq:2:curl" submit={vi.fn()} awake={false}/>)
  expect(screen.getByLabelText('射门出脚窗口')).toBeVisible()
  v.rerender(<StrikeReplay moment={moment} id="seq:2:curl@39,12,67,99,50" success={false}/>)
  expect(screen.getByText(/晚了.*格/)).toBeVisible()
  expect(screen.queryByLabelText('手套触球')).toBeNull()
})
it('防守失误即刻重练，不写回原正式结果',()=>{
  const moment:KeyMoment={...academyTrial(6,'shield',true),kind:'duel',id:'km:defense:retry:track:lanes:craft:tempo:wing:readback:cinema:livefoot:1'}
  moment.duel!.field!.role='DEF'
  moment.sequence=['seq:1:link@30,57,65,0,51']
  Object.assign(moment,{directed:true,outcome:{success:false,optionId:moment.sequence[0]}})
  const before=JSON.stringify(moment)
  render(<RetryDefense moment={moment}/>)
  fireEvent.click(screen.getByText(/重练这次防守/))
  fireEvent.click(screen.getByText('向左合围'))
  expect(screen.getByText(/练习结果/)).toBeVisible()
  expect(JSON.stringify(moment)).toBe(before)
})
