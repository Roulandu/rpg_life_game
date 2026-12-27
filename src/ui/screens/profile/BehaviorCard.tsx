import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { behaviorGuide, behaviorKeys, traitLevel, type Behavior, type BehaviorKey } from '../../../domain'
import { Card } from '../../components/Card'

function TraitRow({ data, name }: { data: Behavior; name: BehaviorKey }) {
  const [title, condition, effect] = behaviorGuide[name]
  const level = traitLevel(data, name)
  const points = data.points[name]
  return (
    <div className="rounded-xl border border-line bg-card-2 p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <strong className={level ? 'text-teal' : 'text-text'}>{title}</strong>
        <span className="text-[11px] text-muted">{level ? level + ' 级' : '积累中'} · {points}/18</span>
      </div>
      <div className="my-2 grid grid-cols-3 gap-1" aria-hidden>
        {[0, 6, 12].map(n => (
          <div key={n} className="h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-teal" style={{ width: Math.min(100, Math.max(0, (points - n) / 6 * 100)) + '%' }} />
          </div>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-text">{condition}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted">{effect}</p>
      {data.evidence[name] && <p className="mt-1 text-[11px] text-teal">{data.evidence[name]}</p>}
    </div>
  )
}

export function BehaviorCard({ data }: { data?: Behavior }) {
  const [expanded, setExpanded] = useState(false)
  if (!data) return null
  const sorted = [...behaviorKeys].sort((a, b) => data.points[b] - data.points[a])
  const active = sorted.filter(k => traitLevel(data, k))
  return (
    <Card className="mb-4">
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left">
        <span className="text-sm font-semibold">行为特质</span>
        <span className="flex items-center gap-2 text-xs text-muted">
          {data.appearances} 场 · 已形成 {active.length}/8
          <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
        </span>
      </button>
      {!expanded && <p className="text-xs text-teal">
        {active.map(k => behaviorGuide[k][0] + ' ' + traitLevel(data, k) + ' 级').join(' · ') ||
          '查看踢法如何影响成长与队友关系'}
      </p>}
      {expanded && <>
        <p className="mb-3 text-xs leading-relaxed text-muted">
          每 6 点升一级。达成条件加 3 点，伤退加 6 点。每三次出场，未触发的特质减 1 点。
          单干和组织会抵消对方的积累，形成新风格后取代旧风格。
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {sorted.map(name => <TraitRow key={name} data={data} name={name} />)}
        </div>
        {data.changes.map((text, i) => <p key={i} className="mt-2 text-xs text-muted">{text}</p>)}
      </>}
    </Card>
  )
}
