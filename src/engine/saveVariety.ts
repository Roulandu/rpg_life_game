import type {KeyMoment,KeyMomentKind} from '../domain'

/** 在本场仍然有球可换时隔开两次解围，数量和出场区间不变。 */
export function spaceClearances(pool:KeyMomentKind[]) {
  for(let i=1;i<pool.length;i++){
    if(pool[i]!=='clearance' || pool[i-1]!=='clearance')continue
    const j=i+1<pool.length?i+1:i-3
    if(j>=0) [pool[i],pool[j]]=[pool[j],pool[i]]
  }
}

export function saveSceneIndex(previous:KeyMoment[],minute:number,titles:string[],offset:number,prior?:string) {
  const used=previous.filter(k=>k.minute===minute).map(k=>k.titleZh)
  const order=titles.map((_,i)=>(offset+i)%titles.length)
  return order.find(i=>!used.includes(titles[i]) && titles[i]!==prior)??order[0]
}
