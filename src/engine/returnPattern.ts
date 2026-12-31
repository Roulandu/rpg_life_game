import type {KeyMomentKind,MatchReport,WorldState} from '../domain'
import {passReceiver} from '../domain'
import {previousFilm} from './previousFilm'
import type {KeyMomentRequest} from './keyMomentGen'

export function varyOpening(pool:KeyMomentKind[],r:KeyMomentRequest){
  if(r.player.position!=='CB' || r.international || pool.length<2)return
  if(pool[0]!==r.previousKinds?.[0])return
  const at=pool[0]==='duel'?1:pool.indexOf('duel')
  if(at>0)[pool[0],pool[at]]=[pool[at],pool[0]]
}

export function canExchange(w:WorldState,r:MatchReport) {
  const prior=previousFilm(w)
  if(prior?.status!=='final' || !prior.userPlayed)return false
  if(prior.homeId!==w.clubId && prior.awayId!==w.clubId)return false
  const last=prior.keyMoments?.find(k=>k.plan==='link' && k.directed && k.sequence?.length && k.outcome)
  if(!last || last.id.includes(':exchange:'))return false
  return pairPresent(w,r)
}

function pairPresent(w:WorldState,r:MatchReport){
  const side=r.homeId===w.clubId?'home':'away'
  const partner=w.office?.pitch?.partner
  return !!partner && passReceiver(r,side,partner)?.id===partner && !!passReceiver(r,side,partner,true)
}


export function recentCorner(w:WorldState,r?:MatchReport){
  if(!r?.userPlayed || r.status!=='final' || r.fixtureId.startsWith('national:'))return
  if(r.homeId!==w.clubId && r.awayId!==w.clubId)return
  return r.keyMoments?.find(m=>m.outcome && m.id.startsWith('km:air:attack:'))?.minute
}

export function returnAir(ms:import('../domain').KeyMoment[],r:KeyMomentRequest,start:number,end:number){
  const minute=r.previousAttack
  if(!minute || r.international || r.player.position!=='CB')return
  const i=ms.findIndex(m=>m.kind==='headerDuel')
  if(i<0)return
  const m=ms[i]
  if(m.minute===minute){
    const lo=i?ms[i-1].minute+1:start
    const hi=i+1<ms.length?ms[i+1].minute-1:end
    m.minute=minute-lo>hi-minute?Math.max(lo,minute-4):Math.min(hi,minute+4)
  }
  return minute
}
