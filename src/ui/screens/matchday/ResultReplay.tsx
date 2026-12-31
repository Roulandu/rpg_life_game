import {useState} from 'react'
import {parseTouch,type KeyMoment,type MatchReport} from '../../../domain'
import {DuelReplay} from './DuelReplay'
import {NetCam} from './NetCam'

export function ResultReplay({moment:m,match:r}:{moment:KeyMoment;match:MatchReport}){
  const [net,change]=useState(false)
  const o=m.outcome!
  if(!o.goal && !o.assist)return <DuelReplay moment={m}/>
  const actual=m.sequence?.at(-1)??o.optionId
  const hasInput=!!parseTouch(actual)
  const home=r.goals.some(g=>g.minute===m.minute && g.side==='home' && (g.isUser || g.isUserAssist))
  return <section aria-label="进球镜头">
    {hasInput && <div className="flex justify-end">
      <button type="button" className="btn-ghost min-h-11 text-xs" onClick={()=>change(!net)}>{net?'回到触球':'门后镜头'}</button>
    </div>}
    {!hasInput || net?<NetCam shot={o.goal?actual:undefined} home={home}/>:<DuelReplay moment={m}/>}
  </section>
}
