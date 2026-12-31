import {Link} from 'react-router-dom'
import type {WorldState} from '../../../domain'

function absent(world:WorldState){
  const r=world.lastMatch
  if(!r || r.status!=='final' || r.userPlayed)return null
  const story=world.office?.pitch
  const memory=story?.memories[0]
  if(!memory || memory.match!==r.fixtureId || memory.season!==r.season || memory.club!==world.clubId)return null
  return {r,memory,story}
}

export function FinishedFixture({world}:{world:WorldState}){
  const record=absent(world)
  if(!record)return null
  const {r,memory,story}=record
  const why=memory.reaction==='recover'?'因伤未登场':'教练未安排登场'
  return <Link to="/match" aria-label="上场缺阵战报" className="mb-2 block border-l-4 border-gold bg-slate-900 p-3 text-white rounded-r-xl">
    <div className="flex justify-between text-xs"><span>第 {r.week} 周 · 完场</span><span>查看战报 ›</span></div>
    <p className="my-1 font-bold">{r.homeName}　{r.homeGoals} – {r.awayGoals}　{r.awayName}</p>
    <p className="text-sm text-gold">{why}{story?.route && memory.kept===undefined?' · 约定顺延':''}</p>
  </Link>
}
