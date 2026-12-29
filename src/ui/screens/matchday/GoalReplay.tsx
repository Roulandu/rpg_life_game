import { NetCam } from './NetCam'
import { useState } from 'react'
import { matchImpact, type MatchReport } from '../../../domain'

function validGoals(match: MatchReport) {
  const goals = [...(match.goals ?? [])].sort((a, b) => a.minute - b.minute)
  if (goals.some(g => !Number.isInteger(g.minute) || g.minute < 0 || g.minute > 90)) return null
  const home = goals.filter(g => g.side === 'home').length
  if (!goals.length || home !== match.homeGoals || goals.length - home !== match.awayGoals) return null
  return goals
}

/** 进球写入有序。同分钟按原有顺序逐球变化，点球大战没有进球记录。 */
export function GoalReplay({ match }: { match: MatchReport }) {
  const [selection, choose] = useState<number>()
  const goals = validGoals(match)
  if (!goals) return null
  const impact = matchImpact(match)
  const focus = goals.findIndex(g => g.minute === impact?.minute && (g.isUser || g.isUserAssist))
  const index = selection ?? (focus < 0 ? goals.length - 1 : focus)
  const goal = goals[index]
  const scored = goals.slice(0, index + 1).filter(g => g.side === 'home').length
  const shot = goal.isUser && match.keyMoments?.find(m => m.minute === goal.minute && m.outcome?.goal)
  function showGoal(button: HTMLButtonElement, i: number) {
    choose(i)
    button.closest('section')?.scrollIntoView?.({ block: 'center', behavior: 'instant' })
  }
  return (
    <section className="mb-4 rounded-xl border border-line bg-card px-3 py-2" aria-label="进球进程">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">进球进程</h2>
        <div className="flex flex-wrap gap-2">
          {goals.map((g, i) => (
            <button key={i} type="button" aria-pressed={index === i}
              aria-label={`${g.minute}′ · 第 ${i + 1} 球`} onClick={e => showGoal(e.currentTarget, i)}
              className="min-h-11 min-w-11 rounded-lg bg-card-2 px-2 text-sm font-bold tabular-nums text-muted aria-pressed:bg-accent aria-pressed:text-accent-ink">
              {g.minute}′
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" className="mt-2 flex items-center gap-3 border-t border-line py-2">
        <strong className="font-mono text-xl text-accent">{scored}–{index + 1 - scored}</strong>
        <div>
          <p className="text-sm font-semibold">{goal.scorerName && `${goal.scorerName} · `}{goal.side === 'home' ? match.homeName : match.awayName}</p>
          {goal.assistName && <p className="text-xs text-muted">助攻 · {goal.assistName}</p>}
        </div>
      </div>
      <NetCam key={index} shot={shot ? shot.outcome?.optionId : undefined} home={goal.side === 'home'} />
    </section>
  )
}
