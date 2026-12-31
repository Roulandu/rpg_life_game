import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { generateWorld } from '../../src/world'
import { STYLE_LABELS, type Route } from '../../src/domain'
import { useGameStore } from '../../src/store'
import { DashboardScreen } from '../../src/ui/screens/DashboardScreen'
import { nextFixtureOf, opponentOfClub } from '../../src/ui/gameHelpers'
import { starterOptions, TEST_NOW } from '../fixtures/career'
import { renderWithRouter } from './renderScreen'

const initial=useGameStore.getState()
afterEach(()=>{cleanup();useGameStore.setState(initial,true)})

function begin(position:'CB'|'ST'|'GK'|'CM',route:Route,injured=false) {
  const w=generateWorld(starterOptions({position}),TEST_NOW)
  const club=w.clubs[w.clubId]
  w.office!.pitch={mode:'manual',club:w.clubId,partner:club.squadIds.find(id=>id!==w.playerId),route,
    trial:{path:['seq:1:block'],line:'守住位置',success:true,scored:false},memories:[]}
  if(injured) Object.assign(w.players[w.playerId],{injury:{daysLeft:5,nameZh:'拉伤',severity:'minor'}})
  useGameStore.setState({world:w,hydrated:true,saves:[]})
  renderWithRouter(<DashboardScreen/>)
  return w
}

const field=()=>within(screen.getByRole('region',{name:'下一战战术板'}))
it('签约后能看下一战并预演实际传球，记忆和体能保持不变',()=>{
  const w=begin('CM','link')
  const f=nextFixtureOf(w,w.clubId)!
  const opponent=opponentOfClub(w,f,w.clubId)!
  const snapshot=JSON.stringify(w)
  const box=screen.getByLabelText('下一战战术板')
  expect(box).toHaveTextContent(opponent.nameZh)
  expect(box).toHaveTextContent(STYLE_LABELS[opponent.style])
  expect(box).toHaveTextContent(f.homeId===w.clubId?'主场':'客场')
  fireEvent.click(field().getByRole('button',{name:/演练约定/}))
  fireEvent.click(field().getByRole('button',{name:'送向左路'}))
  expect(field().getByRole('status')).toHaveTextContent(/传入|后卫封住/)
  fireEvent.click(field().getByRole('button',{name:/再练/}))
  expect(field().getByRole('button',{name:'送向右路'})).toBeVisible()
  expect(JSON.stringify(w)).toBe(snapshot)
})
it.each([['ST','solo',/虚晃/],['CB','link',/向左合围/],['GK','safe',/扑向左侧/]] as const)(
  '%s 演练与实战操作一致',(position,route,action)=>{
    begin(position,route)
    fireEvent.click(field().getByRole('button',{name:/演练约定/}))
    expect(field().getAllByRole('button',{name:action})[0]).toBeVisible()
  })
it.each([['GK','safe'],['CB','link']] as const)('%s 签约演练同样先预选再实时出手',(position,route)=>{
  begin(position,route)
  fireEvent.click(field().getByRole('button',{name:/演练约定/}))
  fireEvent.click(field().getByText('定格读球'))
  expect(field().queryByRole('slider')).toBeNull()
  expect(field().getByText('预选左侧')).toBeVisible()
})
it('伤停期间不推荐演练',()=>{
  begin('ST','solo',true)
  expect(screen.queryByRole('button',{name:/演练约定/})).toBeNull()
  expect(screen.getByRole('button',{name:/查看恢复安排/})).toBeVisible()
})
