import {afterEach,it,expect,vi} from 'vitest'
import {screen,fireEvent,within,cleanup} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {renderWithRouter} from './renderScreen'
import {useGameStore} from '../../src/store'
import {NextPlay} from '../../src/ui/screens/matchday/NextPlay'
import type {MatchMemory,Route} from '../../src/domain'

const original=useGameStore.getState()
afterEach(()=>{cleanup();useGameStore.setState(original,true)})
function game(route?:Route,absent=false){
  const {world:w,report:r}=playToKeyMoments()
  const club=w.clubs[w.clubId]
  const mate=w.players[club.squadIds.find(id=>id!==w.playerId)!]
  Object.assign(r,{userPlayed:true,status:'final',homeGoals:2,awayGoals:1,keyMoments:[]})
  w.players[w.playerId].position='ST'
  const memory:MatchMemory={match:r.fixtureId,season:r.season,minute:71,line:'横传',response:'收到',reaction:'return',
    club:w.clubId,kept:true,success:false,next:route}
  w.office!.pitch={mode:'manual',club:w.clubId,trial:{path:['shoot'],line:'起脚',success:true,scored:false},
    memories:[memory],route,partner:absent?undefined:mate.id}
  const act=vi.fn()
  useGameStore.setState({world:w,actOnCareer:act})
  renderWithRouter(<NextPlay world={w} memory={memory}/>)
  return {act,mate,club,r}
}
it('赛后把真实队友和教练的提议写进回复，选中队友带回原场次',()=>{
  const {act,mate,club,r}=game()
  const scene=screen.getByLabelText('更衣室里的回答')
  expect(scene).toHaveTextContent(mate.nameZh)
  expect(scene).toHaveTextContent(club.coach.nameZh)
  expect(scene).toHaveTextContent(/71′.*守约/)
  expect(scene).toHaveTextContent('2 – 1')
  fireEvent.click(within(scene).getByRole('button',{name:/斜插接应/}))
  expect(act).toHaveBeenCalledWith({type:'nextPlay',match:r.fixtureId,route:'link'})
})
it('搭档离队不代为发言',()=>{
  game(undefined,true)
  expect(screen.getByText(/搭档不在队内/)).toBeVisible()
  expect(screen.getByRole('button',{name:/斜插接应/})).toBeDisabled()
})
it.each(['solo','link','safe'] as const)('已经选择 %s，刷新保留回应，不再展示重复提交',route=>{
  const {act}=game(route)
  expect(screen.getByLabelText('约定回应')).toHaveAttribute('data-route',route)
  expect(screen.queryByLabelText('更衣室里的回答')).toBeNull()
  expect(act).not.toHaveBeenCalled()
})
