import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {playToKeyMoments} from '../fixtures/matchday'
import {useGameStore} from '../../src/store'
import {RehabCard} from '../../src/ui/screens/matchday/RehabCard'

const initial=useGameStore.getState()
afterEach(()=>useGameStore.setState(initial,true))

function reportAtEnd(){
  const {world,report}=playToKeyMoments()
  report.status='final'
  report.userPlayed=true
  report.events=[{type:'injury',minute:84,isUser:true,text:'林远在对抗中受伤。'}]
  world.players[world.playerId].injury={kind:'腹股沟拉伤',daysLeft:46,severity:3}
  world.lastMatch=report
  return {world,match:report}
}

it('本人伤退直接展示记录时间、诊断与康复操作',()=>{
  const props=reportAtEnd()
  const advanceRehab=vi.fn()
  useGameStore.setState({world:props.world,advanceRehab})
  render(<MemoryRouter><RehabCard {...props}/></MemoryRouter>)
  expect(screen.getByText(/84′/)).toBeVisible()
  expect(screen.getByText(/腹股沟拉伤/)).toHaveTextContent('46 天')
  expect(screen.getByText('林远在对抗中受伤。')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:/推进到复出/}))
  expect(advanceRehab).toHaveBeenCalledOnce()
})

it('其他球员、旧战报或恢复后不能套用当前伤情',()=>{
  const props=reportAtEnd()
  const {world,match}=props
  const view=render(<RehabCard world={world} match={{...match,fixtureId:'old'}}/>)
  expect(view.container).toBeEmptyDOMElement()
  match.events[0].isUser=false
  view.rerender(<RehabCard {...props}/>)
  expect(view.container).toBeEmptyDOMElement()
  match.events[0].isUser=true
  world.players[world.playerId].injury=null
  view.rerender(<RehabCard {...props}/>)
  expect(view.container).toBeEmptyDOMElement()
})


it('已有队医决定时先让玩家回应，免去空点康复',()=>{
  const props=reportAtEnd()
  const {world}=props
  Object.assign(world.events,{advice:{season:world.season,status:'open',blocking:true,title:'队医的建议'}})
  render(<MemoryRouter><RehabCard {...props}/></MemoryRouter>)
  expect(screen.getByRole('link',{name:/队医的建议/})).toHaveAttribute('href','/inbox')
  expect(screen.queryByRole('button',{name:/推进到复出/})).toBeNull()
})


it('浅色应用的深色终场封面中，诊断和说明有独立的深底浅字',()=>{
  render(<div className="final-cover"><RehabCard {...reportAtEnd()}/></div>)
  expect(screen.getByLabelText('队医报告')).toHaveClass('bg-slate-900','text-white')
})
