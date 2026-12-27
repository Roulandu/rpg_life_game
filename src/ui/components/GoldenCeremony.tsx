import { useState } from 'react'
import { Award } from 'lucide-react'
import { nationOf, POSITION_LABELS, type GoldenYear, type Nominee } from '../../domain'
import { useGameStore } from '../../store'

function Candidate({ player: p, rank }: { player: Nominee; rank: number }) {
  return <details className="rounded-xl border border-line px-2">
    <summary className="cursor-pointer py-3">
      <strong className="text-teal">第 {rank} 名 · {p.name}</strong>　{p.score.toFixed(1)} 分
      <span className="mt-1 block text-muted">{p.team} · {POSITION_LABELS[p.position]} · {nationOf(p.country)} {p.tier} 级</span>
    </summary>
    <div className="space-y-1 pb-3 leading-relaxed">
      <p>{p.apps} 场 · {p.goals} 球 · {p.assists} 助攻 · 均分 {p.rating.toFixed(1)}</p>
      <p>球队失球 {p.conceded} · {p.honors.join('、') || '本季无冠军'}</p>
      <p className="text-muted">{p.background ? '背景联赛 · 按冠军队赛果模拟' : '联赛个人统计'}</p>
    </div>
  </details>
}

function Reveal({ year, id }: { year: GoldenYear; id: string }) {
  const [step, set] = useState(0)
  const rows = year.ranking
  const rank = rows.findIndex(n => n.id === id) + 1
  const order = [...rows].sort((a, b) => a.name.localeCompare(b.name, 'zh'))
  const complete = step === 3
  return <div className="space-y-2" aria-live="polite">
    {complete ? <div className="rounded-xl bg-card-2 p-3 text-center">
      <Award className="mx-auto text-gold" aria-hidden />
      <p className="my-1 text-base font-bold text-gold">金球奖得主 · {rows[0].name}</p>
      <p>{rows[0].team} · {rows[0].score.toFixed(1)} 分</p>
      <p className="mt-2 text-teal">{rank ? '你的排名 · 第 ' + rank + ' 名' : '本届未进入前十'}</p>
    </div> : <>
      <p className="leading-relaxed">十人候选名单 · {order.map(p => p.name).join('、')}</p>
      <button type="button" className="btn-primary w-full" onClick={() => set(step + 1)}>
        {step === 2 ? '揭晓金球奖得主' : '揭晓第 ' + (3 - step) + ' 名'}
      </button>
      <button type="button" className="btn-ghost w-full" onClick={() => set(3)}>查看全部排名</button>
    </>}
    <p className="text-muted">出场至少 12 次。按评分、出勤、位置贡献、联赛级别和冠军计分。点击名次查看依据。</p>
    <div className="space-y-2">
      {rows.slice(3 - step).map((p, i) => <Candidate key={p.id} player={p} rank={4 - step + i} />)}
    </div>
  </div>
}

export function GoldenCeremony({ season }: { season?: number }) {
  const world = useGameStore(s => s.world)
  const [open, toggle] = useState(false)
  const [selected, choose] = useState(0)
  const years = world?.office?.goldenBalls ?? []
  const year = years.find(y => y.season === (season ?? selected)) ?? years[0]
  if (!world || !year || (season && year.season !== season)) return null
  return <section className="my-3 space-y-2 text-xs">
    <button className="btn-secondary w-full" type="button" aria-expanded={open} onClick={() => toggle(!open)}>
      <Award className="text-gold" size={18} />{year.season} 金球奖颁奖典礼
    </button>
    {open && <>
      {!season && <select aria-label="历届金球奖" value={year.season} onChange={e => choose(Number(e.target.value))}
        className="min-h-11 w-full rounded-xl border border-line bg-transparent px-2">
        {years.map(y => <option value={y.season} key={y.season}>{y.season} 赛季</option>)}
      </select>}
      <Reveal year={year} key={year.season} id={world.playerId} />
    </>}
  </section>
}
