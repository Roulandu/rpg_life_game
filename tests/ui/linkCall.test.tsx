import {it,expect,vi,afterEach} from 'vitest'
import {render,screen} from '@testing-library/react'
import {playToKeyMoments} from '../fixtures/matchday'
import {PassRead} from '../../src/ui/screens/matchday/PassRead'
import {useGameStore} from '../../src/store'
import {academyTrial,type KeyMoment} from '../../src/domain'

const initial=useGameStore.getState()
afterEach(()=>useGameStore.setState(initial,true))
it('约定搭档被盯住时，场上用真实接应号码呼应；没约定则不插话',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const [a,b]=r.lineups![side].filter(p=>!p.isUser && p.position!=='GK')
  r.lineups![side]=[{...a,number:2},{...b,number:17}]
  w.office!.pitch={mode:'manual',club:w.clubId,memories:[],partner:a.id,route:'link'}
  w.lastMatch=r
  useGameStore.setState({world:w})
  const moment:KeyMoment={...academyTrial(1,'ice',true),kind:'bigChance',id:'km:read:lanes:finish:wing:cinema:screenL:55',plan:'link'}
  const show=()=> <PassRead moment={moment} id="seq:1:link" awake={false} submit={vi.fn()}/>
  const v=render(show())
  expect(screen.getByLabelText('场上喊话')).toHaveTextContent(/2 号.*17 号/)
  delete moment.plan
  v.rerender(show())
  expect(screen.queryByLabelText('场上喊话')).toBeNull()
})
