import type { KeyMoment, KeyMomentOption } from './matchTypes'
import { passLane } from './lanes'

export function keeperPossession(m:KeyMoment) {
  return m.id.includes(':craft:') && m.duel?.field?.role==='GK' && m.kind==='save'
}

export function keeperOutlet(m:KeyMoment,id:string) {
  if (!keeperPossession(m)) return
  const key=id.split('@')[0].split(':')[2]
  if (key==='throw' || key==='punt' || key==='reset') return key
}

type Aim={x:number;power:number;timing:number}
export function distribute(m:KeyMoment,o:KeyMomentOption,id:string,a:Aim) {
  const key=keeperOutlet(m,o.id)
  if (key==='punt') {
    const hit=a.power>=70 && a.power<=94
    return {...o,id,labelZh:hit?'高球落进队友起跳区':'长传偏离争顶区',successChance:Number(hit)}
  }
  const lane=passLane(m,id,a.timing)
  const hit=lane.side<0 ? a.x>=60 : a.x<=40
  const labelZh=o.labelZh+(hit?' · 避开逼抢':' · 被前锋断下')
  return {...o,id,labelZh,successChance:Number(hit)}
}
