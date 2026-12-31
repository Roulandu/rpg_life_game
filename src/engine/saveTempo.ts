import {saveScene,type KeyMoment,type KeyMomentKind} from '../domain'
import type {KeyMomentRequest} from './keyMomentGen'

export function varyKeeper(pool:KeyMomentKind[],r:KeyMomentRequest){
  if(r.player.position!=='GK' || r.international || !r.previousKinds)return
  const previous=r.previousKinds
  const index=pool.indexOf('clearance')
  if(index<0)return
  for(let i=0;i<pool.length;i++){
    const next=(index+i)%pool.length
    if(previous.some((k,j)=>k==='clearance' && j%pool.length===next))continue
    pool[index]='save'
    pool[next]='clearance'
    return
  }
}

export function markTarget(ms:KeyMoment[],r:KeyMomentRequest){
  if(r.player.position!=='GK' || r.international)return
  const saves=ms.filter(m=>m.kind==='save' && saveScene(m)!=='cross')
  const prior=r.previousSaves?.find(k=>k.id.includes(':onframe:'))
  const m=saves.find(k=>!prior || saveScene(k)!==saveScene(prior))??saves[0]
  if(!m)return
  m.id+=':onframe:'
  m.promptZh='这球射正！首扑没拿住还能补救，两次失守就会丢球。'+m.promptZh
}
