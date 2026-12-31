import type {KeyMoment,MatchReport} from './matchTypes'

export function lastCorner(report?:MatchReport|null):'L'|'R'|undefined{
  if(!report?.userPlayed || report.status!=='final')return
  const moments=report.keyMoments?.filter(m=>m.directed && m.outcome)??[]
  for(const m of [...moments].reverse()){
    const side=corner(m)
    if(side)return side
  }
}

function corner(m:KeyMoment) {
  const action=m.outcome!.optionId
  const [id,point]=action.split('@')
  if (!point || point.split(',').length!==5 || m.kind==='headerDuel')return
  const shot=/^seq:\d+:(masterShot|shoot|rebound|long|arc)$/.test(id)
  if(!shot && !m.options.find(o=>o.id===id)?.goalOnSuccess)return
  const x=Number(point.split(',')[0])
  if(x>=36 && x<46)return 'L'
  if(x>54 && x<=64)return 'R'
}

export function studied(m:KeyMoment) {
  if(m.id.includes(':studyL:'))return -1
  if(m.id.includes(':studyR:'))return 1
  return 0
}

export function commitment(m:KeyMoment,beat:number,fake:number){
  const seen=studied(m)
  if(!seen)return
  if(fake===20 || fake===80)return {direction:fake<50?-1:1,t:Math.min(1,beat/42),fooled:true}
  if(m.id.includes(':turn:') && beat>42) {
    const load=Math.min(1,(beat-42)/36)
    const shift=.76-1.76*load
    return {direction:shift>=0?seen:-seen,t:Math.abs(shift),fooled:false}
  }
  return {direction:seen,t:Math.min(1,Math.max(0,(beat-9)/43)),fooled:false}
}
