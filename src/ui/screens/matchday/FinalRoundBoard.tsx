import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { displayName, goalDifference, type WorldState } from '../../../domain'
import { liveStandings } from '../../../store'

type Board = NonNullable<ReturnType<typeof liveStandings>>
type Props = { world: WorldState; board: Board }

function Ranking({ world, board }: Props) {
  return (
    <table aria-label="即时积分榜" className="w-full table-fixed text-right text-[11px] tabular-nums">
      <thead className="text-dim">
        <tr>
          <th className="w-6 py-2 text-left">名</th><th className="text-left">球队</th>
          <th className="w-7">升降</th><th className="w-8">净胜</th><th className="w-8">积分</th><th className="w-16">形势</th>
        </tr>
      </thead>
      <tbody>
        {board.table.map(row => (
          <tr key={row.clubId} className={row.clubId === world.clubId ? 'bg-teal/10 font-semibold text-teal' : 'border-t border-line-soft'}>
            <td className="py-1.5 text-left">{row.rank}</td>
            <td className="truncate text-left" title={world.clubs[row.clubId].nameZh}>{world.clubs[row.clubId].nameZh}</td>
            <td>{row.change > 0 ? '+' + row.change : row.change || '–'}</td>
            <td>{goalDifference(row)}</td>
            <td className="font-semibold">{row.points}</td>
            <td className={row.zone === '降级区' ? 'text-gold' : 'text-teal'}>{row.zone}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Elsewhere({ world, board }: Props) {
  return (
    <div className="my-3 space-y-2">
      <h3 className="font-semibold">其他场地</h3>
      {board.games.map(g => (
        <div key={g.id} className="grid grid-cols-[1fr_auto_1fr] gap-2 text-[11px]">
          <span className="truncate text-right">{world.clubs[g.homeId].nameZh}</span>
          <span className="font-mono font-semibold">{g.homeGoals} – {g.awayGoals}</span>
          <span className="truncate">{world.clubs[g.awayId].nameZh}</span>
        </div>
      ))}
      {!board.games.length && <p className="text-muted">没有同时开球的比赛。</p>}
      {board.events.slice(0, 4).map((g, i) => (
        <p key={g.fixtureId + ':' + i} className="text-[11px] text-muted">
          {g.minute}′ · {world.clubs[g.clubId].nameZh} · {displayName(world.players[g.scorerId])} 破门
        </p>
      ))}
    </div>
  )
}

function Scorers({ world, board }: Props) {
  return (
    <div className="space-y-1.5 border-y border-line-soft py-3">
      <h3 className="font-semibold">射手榜</h3>
      {!board.scorers.length && <p className="text-muted">暂无进球</p>}
      {board.scorers.map((p, i) => ({ ...p, rank: i + 1 }))
        .filter(p => p.rank <= 5 || p.id === world.playerId).map(p => (
          <div key={p.id} className="flex items-center gap-2 text-[11px]">
            <span className="w-5 font-mono">{p.rank}</span>
            <span className="truncate">{displayName(world.players[p.id])}{p.id === world.playerId ? ' · 你' : ''}</span>
            <span className="ml-auto shrink-0 text-teal">{p.goals} 球 · {p.assists} 助</span>
          </div>
        ))}
    </div>
  )
}

export function FinalRoundBoard({ world }: { world: WorldState }) {
  const [open, setOpen] = useState(false)
  const board = liveStandings(world)
  const mine = board?.table.find(r => r.clubId === world.clubId)
  if (!board || !mine) return null
  const latest = board.events[0]
  const leader = board.table[0]
  return (
    <section className="card mb-3 px-3 pb-3 text-xs">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left font-semibold">
        末轮实时榜 · {board.minute}′
        <span className="ml-auto text-teal">第 {mine.rank} · {mine.points} 分 {mine.zone}</span>
        <ChevronDown size={14} className={open ? 'rotate-180' : ''} />
      </button>
      <p className="text-[11px] text-muted" aria-live="polite">
        {latest ? latest.minute + '′ ' + world.clubs[latest.clubId].nameZh + ' · ' +
          displayName(world.players[latest.scorerId]) + ' 破门' : '其他场地暂无进球'}
      </p>
      {open && <>
        <p className="mt-2 text-teal">争冠领跑 · {world.clubs[leader.clubId].nameZh} · {leader.points} 分</p>
        <Elsewhere world={world} board={board} />
        <Scorers world={world} board={board} />
        <h3 className="mt-3 font-semibold">即时积分榜</h3>
        <Ranking world={world} board={board} />
        <p className="mt-2 text-[11px] leading-relaxed text-muted">升降以开球前排名为准。名额按当前比分暂算，杯赛冠军席位与附加赛另计。</p>
      </>}
    </section>
  )
}
