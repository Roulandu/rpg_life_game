import {playToKeyMoments} from './matchday'

export function pairedRunners(){
  const {world:w,report:r}=playToKeyMoments()
  const side=r.homeId===w.clubId?'home':'away'
  const outfield=r.lineups![side].filter(player=>!player.isUser && player.position!=='GK')
  const [a,b]=outfield
  w.office!.pitch={mode:'manual',club:w.clubId,memories:[],partner:a.id}
  w.lastMatch=r
  return {w,r,side,a,b} as const
}
