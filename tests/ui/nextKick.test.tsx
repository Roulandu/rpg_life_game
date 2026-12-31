import { afterEach, it, expect, vi } from 'vitest'
import { screen, cleanup, fireEvent } from '@testing-library/react'
import { useGameStore } from '../../src/store'
import { MatchReview } from '../../src/ui/screens/matchday/MatchReview'
import { nextFixtureOf, opponentOfClub } from '../../src/ui/gameHelpers'
import { playToKeyMoments } from '../fixtures/matchday'
import { renderWithRouter } from './renderScreen'

const original=useGameStore.getState()
afterEach(()=>{cleanup();useGameStore.setState(original,true)})
function review() {
  const { world:w, report:r }=playToKeyMoments()
  r.status='final'
  r.userPlayed=true
  r.userRating=8.4
  w.office!.pitch={mode:'manual',club:w.clubId,trial:{path:['seq:1:block'],line:'断球',success:true,scored:false},
    memories:[{match:r.fixtureId,club:w.clubId,season:w.season,minute:66,line:'得分',response:'下次我来接应。',reaction:'press',kept:true,success:true}]}
  const advance=vi.fn()
  useGameStore.setState({world:w,advanceToNextEvent:advance})
  return {w,r,advance,view:()=>renderWithRouter(<MatchReview world={w} club={w.clubs[w.clubId]} match={r}/>)}
}

it('约定旁标出下一场真实对手，直接推进，保留完整赛报',()=>{
  const {w,view,advance}=review()
  view()
  const opponent=opponentOfClub(w,nextFixtureOf(w,w.clubId)!,w.clubId)
  expect(screen.getByLabelText('下一战')).toHaveTextContent(opponent.nameZh)
  expect(screen.getByLabelText('下一战')).toHaveTextContent('8.4')
  fireEvent.click(screen.getByRole('button',{name:/继续我的生涯/}))
  expect(advance).toHaveBeenCalledOnce()
  expect(screen.getByText('文字直播')).toBeInTheDocument()
})

it('已选路线有位置相关的比赛预告，旧赛报不显示推进',()=>{
  const {w,view}=review()
  w.office!.pitch!.route='solo'
  w.office!.pitch!.memories[0].next='solo'
  const {unmount}=view()
  expect(screen.getByLabelText('战术预演')).toHaveTextContent(/吸引|先上抢/)
  unmount()
  w.office!.pitch!.memories.unshift({...w.office!.pitch!.memories[0],match:'later'})
  view()
  expect(screen.queryByLabelText('下一战')).toBeNull()
})

import {render} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {StoryExit} from '../../src/ui/screens/matchday/StoryExit'
it('赛后刚选好下场战术才把推进按钮带到视野内',()=>{
  const {w}=review()
  const view=()=> <MemoryRouter><StoryExit world={w}/></MemoryRouter>
  const v=render(view())
  const node=screen.getByLabelText('下一战')
  node.scrollIntoView=vi.fn()
  w.office!.pitch!.route='safe'
  v.rerender(view())
  expect(node.scrollIntoView).toHaveBeenCalledWith({block:'nearest'})
})
