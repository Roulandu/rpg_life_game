import { useMemo, useState } from 'react'
import { nations, type WorldState } from '../../domain'
import { foreignStandings } from '../../store'
import { Card, SectionTitle } from './Card'

export function WorldTables({ world }: { world: WorldState }) {
  const [country, selectCountry] = useState(world.clubs[world.clubId].countryCode)
  const [tier, selectTier] = useState(1)
  const rows = useMemo(() => foreignStandings(world, country, tier), [world, country, tier])
  return (
    <section className="mt-4 min-w-0">
      <SectionTitle>世界联赛积分榜</SectionTitle>
      <Card className="text-xs">
        <div className="mb-3 grid grid-cols-2 gap-2">
          <select className="min-w-0 rounded-xl bg-card-2 px-2" aria-label="查看联赛国家"
            value={country} onChange={e => selectCountry(e.target.value)}>
            {nations.map(n => <option key={n.code} value={n.code}>{n.nameZh}</option>)}
          </select>
          <select className="min-w-0 rounded-xl bg-card-2 px-2" aria-label="查看联赛级别"
            value={tier} onChange={e => selectTier(Number(e.target.value))}>
            <option value={1}>顶级联赛</option><option value={2}>次级联赛</option>
          </select>
        </div>
        <table className="w-full text-right tabular-nums" aria-label="联赛排名">
          <thead><tr className="text-muted"><th>排名</th><th className="pl-2 text-left">球队</th><th>场</th><th>净胜</th><th>分</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={r.clubId} className={r.clubId === world.clubId ? 'text-accent' : 'border-t border-line-soft'}>
              <td>{i + 1}</td><td className="py-2 pl-2 text-left">{r.name}</td>
              <td>{r.played}</td><td>{r.goalsFor - r.goalsAgainst}</td><td className="font-semibold">{r.points}</td>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </section>
  )
}
