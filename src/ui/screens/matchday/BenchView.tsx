import {displayName,POSITION_LABELS,type MatchReport} from '../../../domain'
import {ComicFrame} from '../ComicFrame'
import './benchView.css'

function user(r:MatchReport){
  return r.lineups && [...r.lineups.home,...r.lineups.away].find(p=>p.isUser)
}

export function leftField(r:MatchReport){
  return r.events.find(e=>e.isUser && e.type==='injury' && e.minute<=r.currentMinute)
}

function observe(r:MatchReport){
  const home=r.lineups?.home.some(p=>p.isUser)
  if(!user(r))return '看台的声浪从背后压过来。'
  const diff=(r.homeGoals-r.awayGoals)*(home?1:-1)
  if(diff===0)return '比分还没拉开。谁能先打破僵局？'
  if(diff<0)return '落后 '+(-diff)+' 球。先想想怎么扳回一个。'
  return '领先 '+diff+' 球。上场后，先把阵脚稳住。'
}

export function BenchView({match:r}:{match:MatchReport}){
  return <section className="bench-shot" aria-label="替补席视角">
    <ComicFrame scene="bench"/>
    <div><b>替补席　/　{r.currentMinute}′</b><p>{observe(r)}</p></div>
  </section>
}

export function EntryBoard({match:r,entry}:{match:MatchReport;entry:number}){
  const p=user(r)
  const pos=r.userPosition?POSITION_LABELS[r.userPosition]:''
  return <section className="bench-shot entry-board" aria-label="换人牌">
    <ComicFrame scene="tunnel"/>
    {p && <strong>↑ {p.number}</strong>}
    <div><b>{entry}′ 替补{pos}</b><p>{p?displayName(p)+'，轮到你了。':'轮到你了。'}</p></div>
  </section>
}
