import { useState } from 'react'
import { gameLine, seasonTurns, type WorldState } from '../../domain'

export function SeasonTurns({ world, year }: { world: WorldState; year: number }) {
  const rows = seasonTurns(world, year)
  if (!rows.length) return null
  return <section className="space-y-2 py-2" aria-label="赛季转折">
    <h3 className="text-sm font-bold">{year} · 赛季转折</h3>
    <ol className="space-y-3 border-l-2 border-accent pl-3">
      {rows.map(g => <li className="text-xs leading-relaxed" key={g.fixture}>
        <strong className="text-accent">{g.tags.join(' · ') || (g.minutes ? '出场回顾' : '球队赛果')}</strong>
        <p className="mt-0.5 text-muted">{gameLine(g)}</p>
      </li>)}
    </ol>
  </section>
}

export function Yearbook({ world }: { world: WorldState }) {
  const games = world.office?.chronicle?.games ?? []
  const years = [...new Set(games.map(g => g.season))].reverse()
  const [year, select] = useState(years[0])
  if (!years.length) return null
  return <details className="card-soft px-3">
    <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">逐季回看</summary>
    <label className="flex items-center gap-3">选择赛季
      <select className="input min-h-11 flex-1" value={year} onChange={e => select(Number(e.target.value))}>
        {years.map(y => <option key={y}>{y}</option>)}
      </select>
    </label>
    <SeasonTurns world={world} year={year} />
  </details>
}
