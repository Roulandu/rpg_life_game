import {it,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {NextPlay} from '../../src/ui/screens/matchday/NextPlay'
import {useGameStore} from '../../src/store'
import type {MatchMemory} from '../../src/domain'

const initial=useGameStore.getState()
afterEach(()=>useGameStore.setState(initial,true))
function game(){
  const {world:w,report:r}=playToKeyMoments()
  Object.assign(r,{userPlayed:true,status:'final',keyMoments:[],userGoals:1})
  w.lastMatch=r
  const memory:MatchMemory={match:r.fixtureId,season:r.season,club:w.clubId,minute:56,line:'传球',response:'再来',reaction:'regular',success:true}
  w.office!.pitch={mode:'manual',club:w.clubId,trial:{path:['shoot'],line:'射门',success:true,scored:true},memories:[memory],route:'solo'}
  const act=vi.fn()
  useGameStore.setState({world:w,actOnCareer:act})
  const show=()=> <NextPlay world={w} memory={memory}/>
  return {w,r,show,act,peer:w.office!.rival!}
}

it('首秀后决选对手认出进球，能按原规则发起同场挑战',()=>{
  const {show,act,peer}=game()
  const view=render(show())
  const msg=screen.getByLabelText('决选对手的来信')
  expect(msg).toHaveTextContent(peer.name)
  expect(msg).toHaveTextContent('进球')
  fireEvent.click(screen.getByText(/回消息/))
  fireEvent.click(screen.getByRole('button',{name:/同场挑战/}))
  expect(act).toHaveBeenCalledWith({type:'rivalChallenge'})
  peer.challenge=true
  view.rerender(show())
  expect(msg).toHaveTextContent('等我们都上场')
  expect(screen.queryByRole('button',{name:/同场挑战/})).toBeNull()
})
it('未出场、非首场和退役不重复来信，同场后引用真实记录',()=>{
  const {show,w,r,peer}=game()
  r.userPlayed=false
  const view=render(show())
  const msg=()=>screen.queryByLabelText('决选对手的来信')
  expect(msg()).toBeNull()
  r.userPlayed=true
  const ms=w.office!.pitch!.memories
  ms.push({...ms[0],match:'earlier'})
  view.rerender(show())
  expect(msg()).toBeNull()
  peer.lastMatch=r.fixtureId
  peer.meetings=['直接交锋 · 挑战成功，自信 +3']
  view.rerender(show())
  expect(msg()).toHaveTextContent(peer.meetings[0])
  peer.retired=w.season
  view.rerender(show())
  expect(msg()).toBeNull()
})
