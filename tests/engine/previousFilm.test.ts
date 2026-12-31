import {it,expect} from 'vitest'
import {playToKeyMoments} from '../fixtures/matchday'
import {previousFilm} from '../../src/engine/previousFilm'
import {generateKeyMoments} from '../../src/engine'
import {createRng} from '../../src/lib'
it('伤停缺席后，从本队最近实际出场查录像，不把别队旧球带入',()=>{
  const {world:w,report:r}=playToKeyMoments()
  const k=r.keyMoments![0]
  Object.assign(k,{kind:'save',directed:true,sequence:['seq:1:block@30,57,65,68,51'],outcome:{optionId:'reflex'}})
  Object.assign(r,{status:'final',userPlayed:true,keyMoments:[k]})
  w.fixtures[r.fixtureId].report=r
  w.lastMatch={...r,fixtureId:'off',userPlayed:false,keyMoments:[]}
  const memory={match:r.fixtureId,club:w.clubId,season:w.season,line:'',response:'',minute:22,reaction:'regular' as const}
  w.office!.pitch={mode:'manual',memories:[memory]}
  expect(previousFilm(w)?.fixtureId).toBe(r.fixtureId)
  const player={...w.players[w.playerId],position:'GK' as const}
  const ms=generateKeyMoments({player,rng:createRng(16),minutes:90,isHome:false,film:{kind:'bait',side:'L',minute:22}})
  expect(ms.find(m=>m.id.includes(':baitL:'))?.id).toContain(':livefoot:')
  memory.club='another'
  expect(previousFilm(w)).toBeUndefined()
})
