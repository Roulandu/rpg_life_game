import {it,expect} from 'vitest'
import {render,screen} from '@testing-library/react'
import {PitchMap} from '../../src/ui/screens/matchday/PitchMap'
import {IDLE_PLAYBACK} from '../../src/store/livePlayback'
import {worldWithKeyMoments} from './matchdayWorld'

it('只在本人伤退发生后从转播移除本人和持球队员标记',()=>{
  const w=worldWithKeyMoments()
  const r=w.lastMatch!
  Object.assign(r,{userPlayed:true,userStarted:true,currentMinute:69,events:[
    {minute:32,type:'injury',text:'队友受伤'},{minute:70,type:'injury',isUser:true,text:'换下'}]})
  const game=()=> <PitchMap world={w} match={r} playback={{...IDLE_PLAYBACK,phase:'playing',carrierId:w.playerId}}/>
  const v=render(game())
  const map=screen.getByTestId('pitch-map')
  expect(map.querySelector('[data-user]')).not.toBeNull()
  r.currentMinute=71
  v.rerender(game())
  expect(map.querySelector('[data-user]')).toBeNull()
  expect(map).not.toHaveTextContent('▼ 我')
})
