import {it,expect} from 'vitest'
import {generateKeyMoments} from '../../src/engine'
import {createRng} from '../../src/lib'
import {playToKeyMoments} from '../fixtures/matchday'

it.each(['CB','GK','CM'] as const)('对手将选边研究带到 %s 对应的回合，避开角球和点球',position=>{
  const {world:w}=playToKeyMoments()
  const player=w.players[w.playerId]
  player.position=position
  const kind=position==='CM'?'screen':'bait'
  const next=generateKeyMoments({player,minutes:90,rng:createRng(81),isHome:true,defendPlan:true,film:{kind,side:'R',minute:51}})
  const marked=next.filter(m=>m.id.includes(':'+kind+'R:'))
  expect(marked).toHaveLength(1)
  expect(['penalty','headerDuel','freeKick']).not.toContain(marked[0].kind)
})
