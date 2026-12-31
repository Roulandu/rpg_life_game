import {it,expect,vi,afterEach} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {useGameStore} from '../../src/store'
import {academyTrial,type KeyMoment} from '../../src/domain'

const initial=useGameStore.getState()
afterEach(()=>useGameStore.setState(initial,true))
it.each(['R','L'])('进球队员 %s 的号码和贴身盯防跟随当前接应身份',lane=>{
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const [a,b]=r.lineups![side].filter(p=>!p.isUser && p.position!=='GK')
  r.lineups![side]=[{...a,number:4},{...b,number:19}]
  w.office!.pitch={mode:'manual',club:w.clubId,memories:[],partner:a.id}
  w.lastMatch=r
  useGameStore.setState({world:w})
  const moment:KeyMoment={...academyTrial(1,'ice',true),kind:'duel',id:'km:defense:lanes:finish:wing:cinema:mark'+lane+':55',plan:'link'}
  render(<PassRead moment={moment} id="seq:2:split" awake={false} submit={vi.fn()}/>)
  expect(screen.getByLabelText('场上喊话')).toHaveTextContent(lane==='R'?'19 号被盯':'4 号被盯')
  expect(screen.getByLabelText('贴防上场进球队员')).toHaveAttribute('data-side',lane)
})
