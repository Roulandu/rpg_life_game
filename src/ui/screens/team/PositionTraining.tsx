import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { POSITION_LABELS as names, computeOverall, keeperCommitment, positionGoal, positionLocked } from '../../../domain'
import type { Position, Retraining, WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

type Props = { world: WorldState; data: Retraining }
const button = 'btn-secondary min-h-11'

function Courses({ world, data }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  const user = world.players[world.playerId]
  const options = (Object.keys(names) as Position[]).filter(pos => pos !== user.position && !data.known.includes(pos))
  const [selected, choose] = useState<Position>()
  const target = selected && options.includes(selected) ? selected : options[0]
  return <>
    {target && <>
      <label className="label" htmlFor="learn-position">学习位置</label>
      <select id="learn-position" className="input" value={target} onChange={e => choose(e.target.value as Position)}>
        {options.map(p => <option key={p} value={p}>
          {names[p]} · 综合 {computeOverall(p, user.attributes).toFixed(1)} · {positionGoal(user.position, p)} 点
        </option>)}
      </select>
      <button className={button} onClick={() => void act({ type: 'learnPosition', position: target })}>开始适应训练</button>
    </>}
    {data.known.filter(pos => pos !== user.position).map(pos =>
      <button className={button} key={pos} disabled={positionLocked(world)}
        onClick={() => void act({ type: 'switchPosition', position: pos })}>切换为{names[pos]}</button>)}
  </>
}

function Plan({ world, plan }: { world: WorldState; plan: NonNullable<Retraining['plan']> }) {
  const act = useGameStore(s => s.actOnCareer)
  const goal = positionGoal(plan.from, plan.to)
  const injured = world.players[world.playerId].injury
  return <>
    <p className="font-semibold text-teal">{names[plan.to]} · 适应 {plan.points}/{goal} · 试踢 {plan.minutes}/30 分钟</p>
    <progress className="w-full accent-[var(--color-accent)]" aria-label="位置适应" max={goal} value={plan.points} />
    {plan.minutes >= 30
      ? <button className={button} disabled={positionLocked(world)}
        onClick={() => void act({ type: 'confirmPosition' })}>正式转型为{names[plan.to]}</button>
      : <button className={button} disabled={plan.points < goal || plan.requested || !!injured}
        onClick={() => void act({ type: 'trialPosition' })}>{plan.requested ? '已申请 · 等待联赛' : '申请联赛试踢'}</button>}
    <button className="btn-ghost min-h-11" onClick={() => void act({ type: 'cancelPosition' })}>取消学习</button>
    <p>试踢仍需入选，累计满 30 分钟可转型。取消会清空进度，保留战报。</p>
  </>
}

function Records({ data }: Pick<Props, 'data'>) {
  return <div className="space-y-1">
    {data.veteran && <p className="font-bold text-teal">职业第二春 · {names[data.veteran]}</p>}
    {data.changes.slice(0, 5).map(c => <p key={c.season + ':' + c.week}>
      {c.season} 第 {c.week} 周 · {names[c.from]} → {names[c.to]}</p>)}
    {data.trials.slice(0, 5).map(t => <p key={t.fixture}>
      {t.season} 第 {t.week} 周 · 试踢{names[t.position]} {t.minutes} 分钟 · 评分 {t.rating?.toFixed(1) ?? '—'}</p>)}
  </div>
}

export function PositionTraining({ world }: { world: WorldState }) {
  const [open, toggle] = useState(false)
  const locked = useGameStore(s => s.busy || !!s.world?.pendingDayPlan || s.world?.lastMatch?.status === 'live')
  const data = world.office?.retraining
  if (!data) return null
  const p = world.players[world.playerId]
  return <section className="card mb-4 px-4 py-2 text-xs">
    <button className="flex min-h-11 w-full items-center gap-2 text-left" aria-expanded={open} onClick={() => toggle(!open)}>
      <span className="section-title">位置转型</span>
      <span className="ml-auto text-teal">{names[p.position]}{data.plan && ' · 学习' + names[data.plan.to]}</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <div className="mb-2 space-y-2 leading-relaxed">
      {keeperCommitment(world) && <p>完成「最后的防线」后可学习其他位置。</p>}
      {!world.retired && !keeperCommitment(world) && <>
        <p>战术训练每天 +2，技术或体能 +1。恢复和伤停暂停。每周最多变更一次主位置。</p>
        <p className="text-muted">30 岁起每次适应额外 +1，首次老将转型心理 +2，上限 96。</p>
        {positionLocked(world) && <p>本周已换位，下周可再次切换。</p>}
        <fieldset className="flex min-w-0 flex-wrap items-center gap-2" disabled={locked}>
          {data.plan ? <Plan world={world} plan={data.plan} /> : <Courses world={world} data={data} />}
        </fieldset>
      </>}
      <Records data={data} />
    </div>}
  </section>
}
