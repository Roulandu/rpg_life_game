import {actionTitle} from './ActionTitle'
import {twoSteps} from './ReadWindow'
import { useState } from 'react'
import type { KeyMoment, MatchReport } from '../../../domain'
import { CutIn } from './CutIn'
import { DuelReplay } from './DuelReplay'
import { Rehearse } from './Rehearse'
import './closing.css'

function name(m: KeyMoment) {
  const o = m.outcome!
  if (o.goal) return '破门'
  if (o.assist) return '助攻'
  const mixed=twoSteps(m)
  if(mixed)return mixed
  if (!o.success) return '失手'
  if (m.kind === 'save') return '救险'
  if (m.kind === 'clearance') return '解围'
  return '成功'
}

function feature(plays: KeyMoment[]) {
  return plays.find(m=>m.outcome?.goal || m.outcome?.assist) ??
    plays.find(m=>m.id.startsWith('km:defense:close:line:')) ?? plays.find(m=>m.plan) ?? plays[0]
}

export function ClosingStory({ match }: {match:MatchReport}) {
  const [minute, set] = useState<number>()
  const plays = match.keyMoments?.filter(m=>m.directed && m.outcome) ?? []
  const selected = plays.find(m=>m.minute===minute) ?? feature(plays)
  if (!selected || !match.userPlayed) return null
  return <section aria-label="我的九十分钟" className="closing-reel">
    <div className="reel-cover"><CutIn key={selected.id} moment={selected}/></div>
    <div className="reel-steps">
      {plays.map(m=><button key={m.id} type="button" aria-pressed={m===selected} onClick={()=>set(m.minute)}>
        <b>{m.minute}′</b> {name(m)}
      </button>)}
    </div>
    <div className="px-3 pb-3">
      <p className="text-sm font-bold leading-6" aria-live="polite">{selected.outcome!.textZh}</p>
      <details key={selected.id}><summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-lime-200">
        ▶　回看 {selected.minute}′ · {actionTitle(selected)}</summary>
        <div className="reel-frame"><DuelReplay moment={selected}/></div>
      </details>
      <Rehearse key={'practice'+selected.id} moment={selected}/>
    </div>
  </section>
}
