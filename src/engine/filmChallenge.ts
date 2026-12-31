import {positionGroup,type KeyMoment,type KeyMomentKind} from '../domain'
import type {KeyMomentRequest} from './keyMomentGen'

function midfieldTrap(r:KeyMomentRequest){
  return !r.international && r.film?.kind==='bait' && positionGroup(r.player.position)==='MID'
}

function moveIntoPlay(pool:KeyMomentKind[],from:number,to:number){
  if(from<0 || from===to)return
  const item=pool[from]
  pool[from]=pool[to]
  pool[to]=item
}

export function reserveFilm(pool:KeyMomentKind[],count:number,r:KeyMomentRequest) {
  if(!midfieldTrap(r))return
  const at=pool.indexOf('duel')
  if(at>=count)moveIntoPlay(pool,at,1)
  const attack=pool.findIndex(k=>!['duel','freeKick','penalty'].includes(k))
  if(attack>=count)moveIntoPlay(pool,attack,pool[0]==='duel'?1:0)
}

export function prepareBait(ms:KeyMoment[],r:KeyMomentRequest){
  if(!midfieldTrap(r))return
  const m=ms.find(k=>k.kind==='duel')
  if(!m)return
  m.id=m.id.replace('km:read:carry:','km:defense:retry:chase:livefoot:')
  m.titleZh='录像里的假动作'
  m.promptZh='他正往你上场封过的那侧沉肩。跟第一步，还是守住重心？'
}
