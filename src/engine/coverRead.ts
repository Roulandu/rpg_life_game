import type {KeyMoment,MatchReport} from '../domain'

function previousZone(m:KeyMoment,line:number[]) {
  if(/:(cutIn|overlap):/.test(m.id))return Math.abs(line[0]-50)>13?'wide':'middle'
  if(line.length===5)return line[4]===75?'wide':'middle'
}

function defended(m:KeyMoment) {
  if(!m.directed || !m.outcome || m.kind!=='duel' || !m.id.includes(':cinema:'))return
  const first=m.sequence?.[0]??m.outcome.optionId
  if(!/^(shoulder|contain|seq:1:jockey)@/.test(first))return
  const line=first.split('@')[1].replace('!','').split(',').map(Number)
  return previousZone(m,line)
}

function eligible(m:KeyMoment) {
  if(m.kind!=='duel' || !m.id.includes(':cinema:') || !m.id.includes(':track:'))return false
  return !!m.sequence || m.options.some(o=>o.id==='shoulder'||o.id==='contain')
}

export function adjustCover(r:MatchReport,m:KeyMoment) {
  if(!eligible(m))return
  if(m.sequence?.length || m.outcome || /:(cutIn|overlap):/.test(m.id))return
  const previous=(r.keyMoments??[]).filter(k=>k.minute<m.minute).reverse().map(defended).find(Boolean)
  if(!previous)return
  const wide=previous==='wide'
  m.id+=wide?':cutIn:':':overlap:'
  m.titleZh=wide?'底线倒三角':'套边反跑'
  m.promptZh=wide?'上次你封了边路，持球人这次急停回看。截住他的回传。':'上次你守在中路，边锋正在绕到你身后。抢在接应之前。'
}
