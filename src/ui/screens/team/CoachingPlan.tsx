import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ATTR_LABELS, TRAINING_LABELS, coachPlan, coachProfile, coachScore, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

function Changes({ world }: { world: WorldState }) {
  const rows = world.office?.coaching?.changes ?? []
  if (!rows.length) return null
  return (
    <div className="mt-2 space-y-1 border-t border-line-soft pt-2 text-[11px] text-muted">
      <p>最近换帅</p>
      {rows.slice(0, 4).map(r => (
        <p key={r.id}>{r.season} 第 {r.week} 周 · {r.before} → {r.after} · {r.reason}</p>
      ))}
    </div>
  )
}

export function CoachingPlan({ world }: { world: WorldState }) {
  const [open, setOpen] = useState(false)
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const coach = world.clubs[world.clubId].coach
  const info = coachProfile(world.seed, coach.id)
  const plan = coachPlan(world)
  const score = coachScore(world)
  const locked = busy || !!world.retired || !!world.pendingDayPlan || world.lastMatch?.status === 'live'
  return (
    <section className="card mb-4 px-4 py-2 text-xs">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left">
        <span className="section-title">教练哲学</span>
        <span className="ml-auto text-teal">{info.title} · {info.role}</span>
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mb-2 space-y-2 leading-relaxed">
        <p>{coach.nameZh}希望你{info.idea}。</p>
        <div className="card-soft space-y-1 p-3">
          <p className="font-medium text-teal">看重{ATTR_LABELS[info.attr]} · 选人评分 {score > 0 ? '+' : ''}{score}</p>
          <p>{TRAINING_LABELS[info.focus]}成长 +8%。完成 6 次该专项训练，转型为{info.role}。</p>
          <p className="text-muted">每课增加信任，结业后{ATTR_LABELS[info.attr]} +1（上限 96），本任主帅选人评分另加 2 分。若有达到门槛的未学绝技，主帅会亲授一招。</p>
        </div>
        {plan
          ? <p className="text-teal">已完成 {plan.lessons}/6 课 · {plan.lessons === 6 ? '转型完成' : '请在周计划安排' + TRAINING_LABELS[info.focus]}</p>
          : <button type="button" className="btn-secondary min-h-11 w-full" disabled={locked}
            onClick={() => void act({ type: 'coachPlan', id: coach.id })}>接受角色转型计划</button>}
        <p className="text-[11px] text-dim">转型保留注册位置。换帅后，信任与选人评分由新帅重新评估。</p>
        <Changes world={world} />
      </div>}
    </section>
  )
}
