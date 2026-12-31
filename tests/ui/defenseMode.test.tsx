import {expect,it,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,type KeyMoment} from '../../src/domain'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'

afterEach(()=>vi.unstubAllGlobals())
function setup(role:'GK'|'MID'|'DEF'){
  const scene=role==='GK'?'rush':role==='DEF'?'track':'chase'
  const m:KeyMoment={...academyTrial(1,'shield',true),kind:role==='GK'?'save':'duel',
    id:'km:defense:'+scene+':retry:lanes:craft:tempo:readback:cinema:livefoot:75',sequence:[]}
  m.duel!.field!.role=role
  const option={...m.options[0],id:role==='DEF'?'seq:1:link':'seq:1:block'}
  const submit=vi.fn()
  render(<DuelPitch moment={m} option={option} submit={submit} awake={false}/>)
  return submit
}

it.each(['GK','MID','DEF'] as const)('%s 实时只见一个定格入口，暂停后可以按方向直接提交',role=>{
  const submit=setup(role)
  expect(screen.queryByText('触球定格')).toBeNull()
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('触球定格'))
  expect(screen.queryByText('定格读球')).toBeNull()
  expect(screen.queryByText(/变向 · (左|右)/)).toBeNull()
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('守右侧'))
  expect(submit).toHaveBeenCalledOnce()
})
it('减弱动态能选辅助定格，中场自己观察球的偏移也能主动打开提示',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  setup('MID')
  fireEvent.click(screen.getByText('触球定格'))
  expect(screen.getByLabelText('变向触球')).toBeVisible()
  expect(screen.queryByText(/变向 · (左|右)/)).toBeNull()
  fireEvent.click(screen.getByText('显示方向提示'))
  expect(screen.getByText(/变向 · (左|右)/)).toBeVisible()
})
