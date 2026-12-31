import {Link,useInRouterContext} from 'react-router-dom'
import type {MatchReport,WorldState} from '../../../domain'
import {rehabDecision,useGameStore} from '../../../store'

export function RehabAction({world}:{world:WorldState}){
  const busy=useGameStore(s=>s.busy)
  const advance=useGameStore(s=>s.advanceRehab)
  const routed=useInRouterContext()
  if(!routed)return null
  const decision=rehabDecision(world)
  if(decision)return <Link className="btn-primary mt-2 min-h-11 w-full" to="/inbox">
    先回应「{decision.title}」 →
  </Link>
  return <Link role="button" to="/game" aria-disabled={busy}
    className="btn-primary mt-2 min-h-11 w-full"
    onClick={e=>{if(busy)e.preventDefault();else void advance()}}>推进到复出 →</Link>
}

export function RehabCard({world,match}:{world:WorldState;match:MatchReport}){
  const injury=world.players[world.playerId].injury
  if(!injury || !match.userPlayed || world.retired || match.status!=='final')return null
  if(world.lastMatch?.fixtureId!==match.fixtureId || world.lastMatch.season!==match.season)return null
  const exit=match.events.find(e=>e.isUser && e.type==='injury')
  if(!exit)return null
  return <section aria-label="队医报告" className="border-y border-amber-300/60 bg-slate-900 p-3 text-sm text-white">
    <h3 className="font-bold text-amber-300">{exit.minute}′ 伤退　/　队医报告</h3>
    {exit.text && <p className="my-1">{exit.text}</p>}
    <strong>{injury.kind} · 还需休养 {injury.daysLeft} 天</strong>
    <RehabAction world={world}/>
    <p className="mt-2 text-xs text-slate-200">跳过因伤缺席的比赛，遇到关键决定或赛季结算时暂停。</p>
  </section>
}
