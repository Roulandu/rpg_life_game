import {useLayoutEffect,useRef} from 'react'
import { celebrationGuide, celebrationOptions, ownGoalToCelebrate } from '../../../domain'
import type { MatchReport, WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

type Props = { fixture: string; minute?: number; hint?: boolean }

function useContinue(fixture:string,minute?:number){
  const panel=useRef<HTMLDivElement>(null)
  const picked=useGameStore(s=>s.world?.lastMatch?.goals.some(g=>g.minute===minute && g.celebration))
  const previous=useRef(picked)
  useLayoutEffect(()=>{
    if(picked && !previous.current)panel.current?.closest('.result-actions')?.scrollIntoView?.({block:'nearest'})
    previous.current=picked
  },[picked,fixture])
  return panel
}

export function Celebration({ fixture, minute, hint }: Props) {
  const panel=useContinue(fixture,minute)
  const world = useGameStore(s => s.world)
  const busy = useGameStore(s => s.busy)
  const act = useGameStore(s => s.actOnCareer)
  const m = world?.lastMatch
  if (!world || !m || m.fixtureId !== fixture || m.status !== 'live') return null
  const goals = m.goals.map((g, index) => ({ g, index })).filter(({ g }) =>
    ownGoalToCelebrate(world, m, g) && (minute === undefined || (g.minute === minute && g.fromKeyMoment)))
  if (!goals.length) return null
  if (hint) return goals.some(({ g }) => !g.celebration)
    ? <p className="mb-2 text-xs text-teal">暂停后可选择进球庆祝</p> : null
  return (
    <div ref={panel} className="my-3 space-y-2 text-xs">
      {goals.map(({ g, index }) => g.celebration
        ? <p key={index} className="text-teal">{g.minute}′ 已选择 · {celebrationGuide[g.celebration.style][0]}</p>
        : <div key={index} className="card-soft p-3">
          <p className="mb-2">{g.minute}′ 进球庆祝 · 可选，终场结算</p>
          <div className="grid grid-cols-2 gap-2">
            {celebrationOptions(world, m).map(style => (
              <button key={style} type="button" disabled={busy} className="btn-secondary min-h-11 flex-col p-2"
                onClick={() => void act({ type: 'celebrate', fixture, index, style })}>
                <span>{celebrationGuide[style][0]}</span>
                <span className="text-[10px] font-normal text-muted">{celebrationGuide[style][1]}</span>
              </button>
            ))}
          </div>
        </div>)}
    </div>
  )
}

export function CelebrationReview({ world, match }: { world: WorldState; match: MatchReport }) {
  const picks = match.goals.filter(g => g.celebration)
  if (!picks.length) return null
  return (
    <section className="card mb-3 space-y-1 p-3 text-xs leading-relaxed">
      <p className="text-teal">进球庆祝 · 各项上限 100</p>
      {picks.map((goal, i) => {
        const style = goal.celebration!.style
        const [title, effect] = celebrationGuide[style]
        return <p key={i}>{goal.minute}′ {title} · {effect} · 生涯 {world.office?.celebrations?.[style]} 次</p>
      })}
    </section>
  )
}
