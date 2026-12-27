import { useState } from 'react'
import { ChevronDown, Sprout } from 'lucide-react'
import { foundationOptions, graduateStatus, type Foundation, type WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import { useGameStore } from '../../store'

function Projects({ world, busy }: { world: WorldState; busy: boolean }) {
  const act = useGameStore(s => s.actOnCareer)
  return <div className="grid gap-2 sm:grid-cols-2">
    {foundationOptions(world).map(o => <button key={o.id} type="button"
      disabled={busy || !!o.reason} onClick={() => void act({ type: 'fund', id: o.id })}
      className="card-soft min-h-11 p-3 text-left disabled:opacity-70 enabled:hover:border-teal">
      <span className="flex flex-wrap justify-between gap-1 font-semibold">
        <span>{o.label}</span><span className="text-teal">{formatMoney(o.cost)}</span>
      </span>
      <span className="mt-1 block text-muted">{o.detail}</span>
      {o.reason && <span className="mt-1 block font-medium">{o.reason}</span>}
    </button>)}
  </div>
}

function Alumni({ world, d }: { world: WorldState; d: Foundation }) {
  if (!d.founder) return null
  return <div className="space-y-2">
    <p className="font-semibold">学校已开办 · 毕业 {d.graduates.length} 人</p>
    <p>每季从退役补员中培养一名新人，优先母队、现队，再看当前联赛。没有空缺时顺延。毕业时技术 +2、潜力 +4，受能力上限约束。</p>
    {d.graduates.length > 0 && <details open>
      <summary className="cursor-pointer py-2">毕业生近况</summary>
      <div className="max-h-64 space-y-2 overflow-y-auto">
        {d.graduates.map(g => <div className="card-soft p-3" key={g.id}>
          <p className="font-semibold">{g.name} · {g.season} 届</p>
          <p className="text-muted">签约 {g.team} · 毕业潜力 {g.potential}</p>
          <p className="text-teal">{graduateStatus(world, g)}</p>
        </div>)}
      </div>
    </details>}
  </div>
}

export function FoundationCard({ world, busy }: { world: WorldState; busy: boolean }) {
  const [open, toggle] = useState(false)
  const d = world.office?.foundation
  if (!d) return null
  return <section className="card mb-3 px-4 py-2">
    <button className="flex min-h-11 w-full flex-wrap items-center gap-2 text-left" aria-expanded={open}
      onClick={() => toggle(!open)}>
      <Sprout size={17} className="text-teal" />
      <span className="section-title">足球公益</span>
      <span className="ml-auto text-xs text-teal">{d.founder ? '足球学校 · ' + d.graduates.length + ' 名毕业生' : '球场与青训'}</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <div className="space-y-3 pb-3 text-xs leading-relaxed">
      <p>母队 · {d.team}（{d.source}）{d.founder && d.founder !== world.playerId ? ' · 前代创办的学校仍在招生' : d.counts.pitch > 0 && ' · 球场已建成'}</p>
      <p className="font-semibold">累计投入 {formatMoney(d.spent)} · 可用现金 {formatMoney(world.finance.balance)}</p>
      <Alumni world={world} d={d} />
      {!world.retired && <p>建球场和办学各一次，其他项目每季各一次。点击直接出资，金额记入活动支出。</p>}
      <Projects world={world} busy={busy} />
      {d.recent.length > 0 && <details>
        <summary className="cursor-pointer py-2">最近 {d.recent.length} 笔公益支出</summary>
        {d.recent.map(r => <p key={r.season + r.id}>{r.season} 第 {r.week} 周 · {r.description}</p>)}
      </details>}
    </div>}
  </section>
}
