import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {academyTrial,controlWindow,manualChoice,type KeyMoment} from '../../src/domain'
import {DuelPitch} from '../../src/ui/screens/matchday/DuelPitch'
import {MatchPace} from '../../src/ui/screens/matchday/TouchPace'

function selectMode(){
  fireEvent.click(screen.getByText('定格读球'))
  fireEvent.click(screen.getByText('触球定格'))
}

function prepared(scene:string){
  const mid=scene==='chase'
  const defender=mid||scene==='track'
  const moment:KeyMoment={...academyTrial(1,'shield',true),kind:defender?'duel':'save',
    id:'km:defense:'+scene+':retry:lanes:craft:tempo:readback:cinema:livefoot:65',sequence:[]}
  moment.duel!.field!.role=mid?'MID':defender?'DEF':'GK'
  const id=scene==='track'?'seq:1:link':'seq:1:block'
  const option={...moment.options[0],id}
  return {moment,option,awake:true}
}

it.each(['rush','cross','close','track','chase'])('%s 定格后由我选边、重看不提交、只结算一次',scene=>{
  const props=prepared(scene)
  const {moment,option}=props
  const submit=vi.fn()
  render(<MatchPace><DuelPitch {...props} submit={submit}/></MatchPace>)
  selectMode()
  fireEvent.click(screen.getByText('再看一遍'))
  expect(submit).not.toHaveBeenCalled()
  const {timing,run}=controlWindow(moment,option.id)
  const btn=screen.getByRole('button',{name:'守'+run+'侧'})
  fireEvent.click(btn)
  fireEvent.click(btn)
  expect(submit).toHaveBeenCalledExactlyOnceWith(option.id+'@'+(run==='左'?30:70)+',57,65,'+timing+',50!')
  expect(manualChoice(moment,option,submit.mock.calls[0][0],true)?.successChance).toBe(1)
})
it('本场下一次防守保留选择，出球不接管，退出后可回实时',()=>{
  const submit=vi.fn()
  const play=(scene:string)=>{
    const props=prepared(scene)
    if(scene==='outlet')props.option.id='seq:2:launch'
    return <MatchPace><DuelPitch key={scene} {...props} submit={submit}/></MatchPace>
  }
  const v=render(play('rush'))
  selectMode()
  v.rerender(play('outlet'))
  expect(screen.queryByText('守左侧')).toBeNull()
  v.rerender(play('cross'))
  fireEvent.click(screen.getByText('回到实时'))
  expect(screen.getByText('左移')).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
})
it('选错方向不替玩家改对，离开比赛清除偏好',()=>{
  const submit=vi.fn()
  const props=prepared('close')
  const tree=<MatchPace><DuelPitch {...props} submit={submit}/></MatchPace>
  const v=render(tree)
  selectMode()
  const {run}=controlWindow(props.moment,props.option.id)
  fireEvent.click(screen.getByText(run==='左'?'守右侧':'守左侧'))
  expect(manualChoice(props.moment,props.option,submit.mock.calls[0][0],true)?.successChance).toBe(0)
  v.unmount()
  render(tree)
  fireEvent.click(screen.getByText('定格读球'))
  expect(screen.getByText('触球定格')).toBeVisible()
})


it('从第一帧就锁住方向，不能在动画开始前抢答',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:false}))
  vi.stubGlobal('requestAnimationFrame',()=>13)
  try{
    render(<DuelPitch {...prepared('close')} submit={vi.fn()}/>)
    selectMode()
    expect(screen.getByText('守左侧')).toBeDisabled()
  }finally{vi.unstubAllGlobals()}
})


it('近射定格时球移出中线，中场能看到支撑脚方向',()=>{
  const view=(kind:string)=><DuelPitch key={kind} {...prepared(kind)} submit={vi.fn()}/>
  const v=render(view('close'))
  selectMode()
  const ball=screen.getByLabelText('射向球门的来球')
  const x=Number(ball.getAttribute('transform')!.split('(')[1].split(' ')[0])
  expect(Math.abs(x-250)).toBeGreaterThan(60)
  v.rerender(view('chase'))
  selectMode()
  fireEvent.click(screen.getByText('显示方向提示'))
  expect(screen.getByText(/变向 · (左|右)/)).toBeVisible()
})
