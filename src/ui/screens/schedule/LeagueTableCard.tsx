import type { League, LeagueTableRow, WorldState } from '../../../domain'
import { tiedLeagueRanks } from '../../../domain'
import { Card, SectionTitle } from '../../components/Card'
import { rankLabel } from '../../gameHelpers'
import clsx from 'clsx'

type Zone = 'promotion' | 'relegation' | null

/** 升降级区看的是表序，不是并列名次，所以这里继续用下标。 */
function zoneOf(league: League, index: number): Zone {
  if (league.tier === 2 && index < league.promotionSlots) return 'promotion'
  if (league.tier === 1 && index >= league.clubIds.length - league.relegationSlots) return 'relegation'
  return null
}

export function LeagueTableCard({
  world,
  league,
  table,
  clubId,
}: {
  world: WorldState
  league: League
  table: LeagueTableRow[]
  clubId: string
}) {
  const tied = tiedLeagueRanks(table)
  const userRank = table.find((row) => row.clubId === clubId)?.rank ?? 0

  return (
    <>
      <div className="mb-2 flex items-center justify-between px-1">
        <SectionTitle>当前排名</SectionTitle>
        <span data-testid="league-user-position" className="text-[11px] text-accent">
          第 {rankLabel(userRank, tied.has(userRank))} 名
        </span>
      </div>
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <div className="grid grid-cols-[28px_1fr_26px_26px_26px_30px] gap-1 border-b border-line-soft px-3 py-2 text-[10px] text-dim">
            <span className="text-right">#</span>
            <span>球队</span>
            <span className="text-right">赛</span>
            <span className="text-right">平</span>
            <span className="text-right">净</span>
            <span className="text-right">分</span>
          </div>
          <div className="divide-y divide-line-soft">
            {table.map((row, index) => (
              <TableRow
                key={row.clubId}
                name={world.clubs[row.clubId]?.nameZh ?? row.clubId}
                row={row}
                rank={rankLabel(row.rank, tied.has(row.rank))}
                zone={zoneOf(league, index)}
                isUser={row.clubId === clubId}
              />
            ))}
          </div>
        </div>
      </Card>
      <p className="mt-2 px-1 text-[10px] text-dim">
        {league.tier === 1 ? `末 ${league.relegationSlots} 名降级。` : `前 ${league.promotionSlots} 名升级。`}
        胜 3 分，平 1 分。
      </p>
    </>
  )
}

function TableRow({
  name,
  row,
  rank,
  zone,
  isUser,
}: {
  name: string
  row: LeagueTableRow
  rank: string
  zone: Zone
  isUser: boolean
}) {
  const diff = row.goalsFor - row.goalsAgainst
  return (
    <div
      data-testid={`league-row-${row.clubId}`}
      className={clsx(
        'grid grid-cols-[28px_1fr_26px_26px_26px_30px] items-center gap-1 px-3 py-2 text-[11px]',
        isUser ? 'bg-accent/10 text-accent' : 'text-muted',
      )}
    >
      <span className="flex items-center justify-end gap-1">
        {zone === 'promotion' ? <span className="size-1.5 rounded-full bg-accent" aria-label="升级区" /> : null}
        {zone === 'relegation' ? <span className="size-1.5 rounded-full bg-danger" aria-label="降级区" /> : null}
        <span
          data-testid={`league-rank-${row.clubId}`}
          title={rank.startsWith('=') ? `并列第 ${rank.slice(1)} 名` : undefined}
          className={clsx('font-mono text-[10px]', isUser ? 'text-accent' : 'text-dim')}
        >
          {rank}
        </span>
      </span>
      <span className={clsx('truncate', isUser ? 'font-medium text-accent' : 'text-text')}>{name}</span>
      <span className="text-right font-mono text-[10px] text-dim">{row.played}</span>
      <span className="text-right font-mono text-[10px] text-dim">{row.drawn}</span>
      <span className="text-right font-mono text-[10px] text-dim">
        {diff > 0 ? '+' : ''}
        {diff}
      </span>
      <span className={clsx('text-right font-mono', isUser ? 'text-accent' : 'text-text')}>{row.points}</span>
    </div>
  )
}
