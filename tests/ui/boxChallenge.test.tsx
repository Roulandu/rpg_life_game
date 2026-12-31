import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,touchTarget,type KeyMoment} from '../../src/domain'
import {AerialRead,CrossFlight} from '../../src/ui/screens/matchday/AerialRead'
import {KickCloseup} from '../../src/ui/screens/matchday/KickCloseup'

const moment:KeyMoment={...academyTrial(2,'ice',false),id:'km:air:attack:km:read:lanes:craft:wing:readback:2',kind:'headerDuel'}
it('头球瞄准时看守门人移动，辅助可看空当',()=>{
  const id='seq:1:shoot'
  render(<AerialRead moment={moment} id={id} submit={vi.fn()} awake={false}/>)
  expect(screen.queryByText(/空当在/)).toBeNull()
  const side=touchTarget(moment,id).x<50?'左':'右'
  expect(screen.getByLabelText('门将封近角')).toHaveAttribute('data-open',side)
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.getByText(new RegExp('空当在'+side))).toBeVisible()
})
it('防守角球只画己方身后球门和抢点对手',()=>{
  render(<CrossFlight end="defend" stage={.7} side={1} open={-1}/>)
  expect(screen.getByLabelText('禁区抢点')).toBeVisible()
  expect(screen.queryByLabelText('门将封近角')).toBeNull()
  expect(screen.getByLabelText('本方门线')).toBeVisible()
})
it('后点接力的球先到队友脚下，然后才射门',()=>{
  const props={result:{x:350,y:78,success:true},side:1,open:1,end:'attack' as const,relay:true}
  const v=render(<CrossFlight {...props} stage={1.5}/>)
  const ball=()=>screen.getByLabelText('传中足球')
  expect(Number(ball().getAttribute('cy'))).toBeGreaterThan(145)
  expect(screen.getByLabelText('后点接应')).toBeVisible()
  v.rerender(<CrossFlight {...props} stage={2}/>)
  expect(Number(ball().getAttribute('cy'))).toBeLessThan(123)
  expect(screen.getByLabelText('球网震动')).toBeVisible()
  v.rerender(<CrossFlight {...props} result={{...props.result,success:false}} stage={2}/>)
  expect(screen.queryByLabelText('球网震动')).toBeNull()
})
it('真实看台下射手由抬头观察变为盯球发力',()=>{
  const view=render(<KickCloseup blind turn={.15} defense={false} hit={false} direction={1}/>)
  expect(screen.getByLabelText('射手观察')).toBeVisible()
  expect(screen.getByRole('img').querySelector('image')).toBeTruthy()
  view.rerender(<KickCloseup blind turn={1} defense={false} hit direction={1}/>)
  expect(screen.getByLabelText('射手发力')).toBeVisible()
  expect(screen.getByLabelText('脚背触球')).toBeVisible()
})


it('左侧传中时攻守标志避让足球，射手摆臂随重心变化',()=>{
  const view=render(<CrossFlight end="attack" stage={.32} side={-1}/>)
  expect(screen.getByText('↑ 对方球门 · 攻').parentElement).toHaveAttribute('transform','translate(309 0)')
  view.rerender(<KickCloseup blind turn={.18} defense={false} hit={false} direction={1}/>)
  const arm=()=>screen.getByLabelText('摆臂平衡').getAttribute('transform')
  const initial=arm()
  view.rerender(<KickCloseup blind turn={.85} defense={false} hit direction={1}/>)
  expect(arm()).not.toBe(initial)
})

