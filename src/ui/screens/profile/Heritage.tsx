import { useState } from 'react'
import { History } from 'lucide-react'
import {
  ARCHETYPE_LABELS, NATIONALITIES, POSITION_LABELS, nationOf, type Successor, type WorldState,
} from '../../../domain'
import { useGameStore } from '../../../store'

type Props = { world: WorldState }

function RecordBook({ world }: Props) {
  const rows = world.office?.heritage?.ancestors ?? []
  if (!rows.length) return null
  const target = Math.max(...rows.map(r => r.goals))
  return <div className="space-y-3">
    <p className="text-teal">历代单人生涯进球纪录 · {target} 球</p>
    {[...rows].reverse().map((a, i) => <article key={a.id} className="break-words rounded-xl bg-white/5 p-3">
      <h4 className="font-semibold">第 {rows.length - i} 代 · {a.name}</h4>
      <p className="text-muted">{a.season} 赛季退役 · {a.team}{a.school && ' · 青训导师'}</p>
      <p>{a.apps} 场 · {a.goals} 球 · {a.assists} 助攻 · {a.awards} 项荣誉</p>
      {a.technique && <details>
        <summary className="min-h-11 cursor-pointer py-3 text-accent">招牌 · {a.technique.name} · 成功 {a.technique.successes} 次</summary>
        <p>{a.technique.pupils.length ? a.technique.pupils.map(s => s.season + ' · ' + s.name).join('，') : '未收徒'}</p>
      </details>}
      {(a.golden.length > 0 || a.champions.length > 0) && <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-gold">查看这段生涯的足坛大事</summary>
        {a.champions.map(c => <p key={c.season}>{c.season} 世界冠军 · {nationOf(c.country)}</p>)}
        {a.golden.map(g => <p key={g.season}>{g.season} 金球奖 · {g.name}（{g.team}）</p>)}
      </details>}
    </article>)}
  </div>
}

function Enrollment({ world }: Props) {
  const start = useGameStore(s => s.startSuccessor)
  const busy = useGameStore(s => s.busy)
  const [spec, set] = useState<Successor>({
    name: '', clubId: world.clubId, position: 'CM', nationality: '中国', archetype: 'technician', origin: 'trial',
  })
  const school = world.office?.legacyPath === 'mentor' || world.office?.heritage?.ancestors.some(a => a.school)
  const clubs = Object.values(world.leagues).flatMap(l => l.clubIds.map(id => [id, l.nameZh + ' · ' + world.clubs[id].nameZh]))
  function select(field: keyof Successor, label: string, options: string[][]) {
    return <label className="min-w-0">{label}
      <select aria-label={label} className="input min-h-11" value={spec[field]}
        onChange={e => set({ ...spec, [field]: e.target.value })}>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select>
    </label>
  }
  return <fieldset disabled={busy} className="min-w-0 space-y-3">
    <legend className="font-semibold">从 {world.season} 赛季开始 · 16 岁</legend>
    <p className="text-muted">保留退役原档。新球员在同一世界签约，重新建立能力、财务和人际关系，默认离线游玩。</p>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <label className="min-w-0">新球员姓名
        <input className="input min-h-11" maxLength={24} value={spec.name}
          onChange={e => set({ ...spec, name: e.target.value })} placeholder="输入姓名" />
      </label>
      {select('nationality', '国籍', NATIONALITIES.map(n => [n, n]))}
      {select('position', '位置', Object.entries(POSITION_LABELS))}
      {select('archetype', '踢法', Object.entries(ARCHETYPE_LABELS))}
      {select('origin', '出身', school ? [['trial', '公开试训'], ['school', '前代青训门徒']] : [['trial', '公开试训']])}
      {select('clubId', '签约球队', clubs)}
    </div>
    <button type="button" className="btn-primary min-h-11 w-full" disabled={!spec.name.trim()}
      onClick={() => void start(spec)}>创建独立传承存档</button>
  </fieldset>
}

export function Heritage() {
  const world = useGameStore(s => s.world)
  const d = world?.office?.heritage
  if (!world || (!world.retired && !d?.ancestors.length)) return null
  return <section className="card mb-3 space-y-3 p-4 text-sm">
    <h3 className="section-title flex flex-wrap items-center gap-2">
      <History size={16} className="text-gold" />跨世代传承
      <span className="ml-auto text-xs text-teal">第 {(d?.ancestors.length ?? 0) + 1} 代{d?.origin === 'school' && ' · 青训出身'}</span>
    </h3>
    <RecordBook world={world} />
    {world.retired && <><LegacyChoice world={world} /><Enrollment key={world.playerId} world={world} /></>}
  </section>
}

function LegacyChoice({ world }: Props) {
  const act = useGameStore(s => s.actOnCareer)
  return world.office?.legacyPath
      ? <p>{world.office.legacyPath === 'home' ? '回到故乡，陪伴家人' : '担任导师，下一代可从青训出发'}</p>
      : <div className="grid gap-2">
        <p>挂靴后，想把时间留给谁？选定后将写入生涯。</p>
        <button className="btn-secondary" onClick={() => void act({ type: 'legacyPath', id: 'home' })}>回乡陪伴家人</button>
        <button className="btn-secondary" onClick={() => void act({ type: 'legacyPath', id: 'mentor' })}>义务指导青训球员</button>
      </div>
}
