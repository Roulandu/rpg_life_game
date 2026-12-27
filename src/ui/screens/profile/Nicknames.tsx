import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { nicknameTitles, type MatchReport, type NickFact, type WorldState } from '../../../domain'

function Origin({ fact, title }: { fact: NickFact; title: string }) {
  const times = (list: number[]) => list.map(n => n + '′').join('、')
  return (
    <div className="mt-1 leading-relaxed">
      <p className="text-muted">{title} · {fact.season} 第 {fact.week} 周</p>
      <p>{fact.team} {fact.scored}–{fact.conceded} {fact.opponent}</p>
      <p>{fact.started ? '首发' : '替补'} {fact.minutes} 分钟 · 评分 {fact.rating.toFixed(1)}</p>
      {fact.goals.length > 0 && <p>进球 · {times(fact.goals)}</p>}
      {fact.assists.length > 0 && <p>助攻 · {times(fact.assists)}</p>}
    </div>
  )
}

export function MatchNickname({ world, match }: { world: WorldState; match: MatchReport }) {
  const row = world.office?.nicknames?.find(r => r.latest.fixture === match.fixtureId && r.latest.season === match.season)
  if (!row) return null
  return <p className="card mb-3 p-3 text-xs text-teal">
    看台呼声 · {nicknameTitles[row.key]} · {row.count === 1 ? '首次叫响' : '第 ' + row.count + ' 次'}
  </p>
}

export function Nicknames({ world }: { world: WorldState }) {
  const [open, setOpen] = useState(false)
  const rows = world.office?.nicknames ?? []
  return (
    <section className="card mb-3 px-4 py-2 text-xs">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left">
        <span className="section-title">球迷外号</span>
        <span className="ml-auto text-teal">{rows.length ? nicknameTitles[rows[0].key] : '尚未获得'}</span>
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mb-2 space-y-2">
        <p className="leading-relaxed text-muted">帽子戏法、绝杀、助攻或高分零封都可能让球迷记住你。每个新外号使球迷基础和信任各增加 2 点，上限 100。</p>
        {rows.map((r, i) => <article key={r.key} className="card-soft p-3">
          <strong className="text-teal">{i === 0 ? '当前 · ' : ''}{nicknameTitles[r.key]} · {r.count} 次</strong>
          <Origin fact={r.first} title="首次叫响" />
          {r.count > 1 && <Origin fact={r.latest} title="最近一次" />}
        </article>)}
      </div>}
    </section>
  )
}
