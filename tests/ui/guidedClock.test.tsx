import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'
import {academyTrial,type KeyMoment} from '../../src/domain'

function play(m:KeyMoment,id:string){
  const submit=vi.fn()
  render(<DuelPitch moment={m} option={{...m.options[0],id}} awake={false} submit={submit}/>)
  fireEvent.click(screen.getByText('定格读球'))
  return submit
}

it.each(['DEF','GK'] as const)('防守决选 %s 用正式赛选边和恢复流程',role=>{
  const m=academyTrial(1,'shield',true)
  m.duel!.field!.role=role
  const submit=play(m,'seq:1:block')
  expect(screen.queryByRole('slider')).toBeNull()
  fireEvent.click(screen.getByText('预选左侧'))
  fireEvent.click(screen.getByText(/恢复实时/))
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(/现在.*左/))
  expect(submit).toHaveBeenCalledOnce()
})

it.each([['save','block',/扑向右侧/],['duel','link',/向右合围/],['duel','block',/封住右路/],['headerDuel','shoot',/起跳 · 顶向右侧/]] as const)(
'定格 %s %s 可以切换成辅助后锁在选中时刻',(kind,action,button)=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind,id:'km:defense:close:retry:lanes:craft:wing:tempo:readback:cinema:livefoot:4'}
  if(kind==='save')m.duel!.field!.role='GK'
  const submit=play(m,'seq:1:'+action)
  fireEvent.click(screen.getByRole('button',{name:/辅助拖动/}))
  const slider=screen.getByRole('slider')
  fireEvent.change(slider,{target:{value:'44'}})
  expect(screen.getByText(/锁定第 44 格/)).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(button))
  const touch=submit.mock.calls[0][0].split('@')[1].split(',')
  expect(touch[3]).toBe('44')
  expect(touch[4]).not.toBe('51')
})


it('拖动到 100 后逐格调回，也可以重置到起点',()=>{
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:'duel',id:'km:defense:close:retry:lanes:craft:tempo:readback:cinema:livefoot:4'}
  const submit=play(m,'seq:1:block')
  fireEvent.click(screen.getByRole('button',{name:/辅助拖动/}))
  const slider=screen.getByRole('slider')
  fireEvent.change(slider,{target:{value:'100'}})
  fireEvent.click(screen.getByLabelText('后退一格'))
  expect(slider).toHaveValue('99')
  fireEvent.click(screen.getByText('回到起点'))
  expect(slider).toHaveValue('0')
  fireEvent.click(screen.getByLabelText('前进一格'))
  expect(slider).toHaveValue('1')
  expect(submit).not.toHaveBeenCalled()
})
