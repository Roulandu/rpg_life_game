import {GoalBeat} from './GoalBeat'
import { useState } from 'react'
import type { MatchReport } from '../../../domain'

function between(match:MatchReport, until:number) {
  const last = Math.max(0,...(match.keyMoments??[]).filter(m=>m.outcome).map(m=>m.minute))
  let home=0,away=0
  return match.goals.slice().sort((a,b)=>a.minute-b.minute).map(g=>{
    if (g.side==='home') home++
    else away++
    return {...g,score:home+'–'+away}
  }).filter(g=>g.minute>last && g.minute<=until)
}

export function ScoreBridge({match,until}:{match:MatchReport;until:number}) {
  const goals=between(match,until)
  const [index,pick]=useState<number>()
  if (!goals.length) return null
  const goal=index==null?undefined:goals[index]
  return <section aria-label="刚才的进球" className="score-bridge">
    <div className="flex items-center gap-2 flex-wrap">
      <span>进球回顾</span>
      {goals.map((g,i)=><button key={i} className="min-h-11 font-bold px-2"
        aria-label={'回放 '+g.minute+'′ '+g.scorerName} aria-pressed={index===i}
        onClick={()=>pick(i===index?undefined:i)}>{g.minute}′ {g.score}</button>)}
    </div>
    {goal && <GoalBeat key={index} match={match} goal={goal}/>}
  </section>
}
