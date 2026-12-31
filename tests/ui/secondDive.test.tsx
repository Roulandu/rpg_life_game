import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {ReadTrace} from '../../src/ui/screens/matchday/ReadTrace'
import {KeeperRead} from '../../src/ui/screens/matchday/KeeperRead'
import {controlWindow,academyTrial,type KeyMoment} from '../../src/domain'

const keeper:KeyMoment={...academyTrial(1,'shield',true),kind:'save',id:'km:defense:rush:retry:lanes:tempo:livefoot:onframe:45'}
keeper.duel!.field!.role='GK'
function action(win:boolean,second=false){
  const key=second?'seq:2:press':'seq:1:block'
  const {timing,run}=controlWindow(keeper,key)
  return key+'@'+((run==='左')===win?30:70)+',57,65,'+timing+',51'
}
const first=action(false)
const loose={...keeper,sequence:[first]}
it('首扑失位仍在门线前，二扑视角没有重播同一个射手摆腿',()=>{
  const v=render(<ReadTrace moment={loose} input={first}/>)
  expect(screen.getByLabelText('门前活球')).toBeVisible()
  v.rerender(<KeeperRead moment={loose} id="seq:2:press" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('门线前的第二落点')).toBeVisible()
  expect(screen.queryByLabelText(/射手重心/)).toBeNull()
  expect(screen.getByText(/盯住反弹/)).toBeVisible()
})
it.each([true,false])('续扑成功 %s 与越线复盘分开，真实方向决定触球位置',win=>{
  const second=action(win,true)
  const m={...loose,sequence:[first,second]}
  render(<ReadTrace moment={m} input={second}/>)
  const trace=screen.getByLabelText('门线续扑')
  expect(trace).toHaveAttribute('data-side',controlWindow(keeper,'seq:2:press').run)
  expect(screen.getByLabelText(win?'手套触球':'越过门线')).toBeVisible()
})
it('旧回合和首扑成功不进入二扑',()=>{
  const v=render(<ReadTrace moment={{...loose,id:'km:defense:close:123'}} input={first}/>)
  expect(screen.queryByLabelText('门前活球')).toBeNull()
  v.rerender(<ReadTrace moment={{...keeper,sequence:[action(true)]}} input={action(true)}/>)
  expect(screen.queryByLabelText('门前活球')).toBeNull()
})
