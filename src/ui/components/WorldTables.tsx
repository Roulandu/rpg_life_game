import { SquadReport } from './SquadScout'
import { Fragment, useMemo, useState } from 'react'
import { nations, type WorldState } from '../../domain'
import { foreignStandings } from '../../store'
import { Card, SectionTitle } from './Card'

export function WorldTables({ world }: { world: WorldState }) {
  const [country, selectCountry] = useState(world.clubs[world.clubId].countryCode)
  const [tier, selectTier] = useState(1)
  const [selected, select] = useState<string>()
  const rows = useMemo(() => foreignStandings(world, country, tier), [world, country, tier])
  return (
    <section className="mt-4 min-w-0">
      <SectionTitle>世界联赛积分榜</SectionTitle>
      <Card className="text-xs">
        <div className="mb-3 grid grid-cols-2 gap-2">
          <select className="min-w-0 rounded-xl bg-card-2 px-2" aria-label="查看联赛国家"
            value={country} onChange={e => { selectCountry(e.target.value); select(undefined) }}>
            {nations.map(n => <option key={n.code} value={n.code}>{n.nameZh}</option>)}
          </select>
          <select className="min-w-0 rounded-xl bg-card-2 px-2" aria-label="查看联赛级别"
            value={tier} onChange={e => { selectTier(Number(e.target.value)); select(undefined) }}>
            <option value={1}>顶级联赛</option><option value={2}>次级联赛</option>
          </select>
        </div>
        <p className="mb-2 text-muted">点选队名，查看阵容与位置深度。</p>
        <table className="w-full text-right tabular-nums" aria-label="联赛排名">
          <thead><tr className="text-muted"><th>排名</th><th className="pl-2 text-left">球队</th><th>场</th><th>净胜</th><th>分</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <Fragment key={r.clubId}>
            <tr className={r.clubId === world.clubId ? 'text-accent' : 'border-t border-line-soft'}>
              <td>{i + 1}</td><td className="pl-2 text-left">
                <button type="button" className="min-h-11 text-left underline decoration-dotted underline-offset-4"
                  aria-expanded={selected === r.clubId} aria-label={'考察 ' + r.name}
                  onClick={() => select(selected === r.clubId ? undefined : r.clubId)}>{r.name}</button>
              </td>
              <td>{r.played}</td><td>{r.goalsFor - r.goalsAgainst}</td><td className="font-semibold">{r.points}</td>
            </tr>
            {selected === r.clubId && <tr><td colSpan={5}><SquadReport world={world} id={r.clubId} /></td></tr>}
            </Fragment>
          ))}</tbody>
        </table>
      </Card>
    </section>
  )
}
