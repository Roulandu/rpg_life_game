import {positionGroup,type KeyMomentKind} from '../domain'
import type {KeyMomentRequest} from './keyMomentGen'

export function tempoPool(pool:KeyMomentKind[],r:KeyMomentRequest){
  if(r.player.position==='CB'){
    const setPiece=pool.find(k=>k==='freeKick'||k==='cross')
    const rotate=r.defendPlan?r.previousKinds?.includes('clearance'):pool[0]!=='clearance'
    const deliver=setPiece && rotate
    const core=new Set<KeyMomentKind>(['duel','headerDuel',deliver?setPiece:'clearance'])
    return [...new Set(pool.filter(kind=>core.has(kind)))]
  }
  if(r.international)return pool
  const prior=r.previousKinds
  if(!prior?.length)return pool
  const next=prior.includes('penalty')?pool.filter(k=>k!=='penalty'):pool
  if(!['FWD','MID'].includes(positionGroup(r.player.position)))return next
  const kinds=[...new Set(next)]
  const fresh=kinds.filter(k=>!prior.includes(k))
  const repeat=kinds.filter(k=>prior.includes(k))
  return [...fresh,...repeat]
}
