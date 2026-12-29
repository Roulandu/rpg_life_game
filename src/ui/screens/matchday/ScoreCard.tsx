import { Award, CalendarDays } from 'lucide-react'
import type { MatchReport } from '../../../domain'
import { formatRating } from '../../../lib'
import clsx from 'clsx'

export function ScoreCard({
  match,
  clubId,
  stadium,
  liveMinute,
  ended,
}: {
  match: MatchReport
  clubId: string
  stadium: string
  liveMinute: number | null
  ended?: boolean
}) {
  const live = liveMinute != null

  return (
    <section className="card mb-3 overflow-hidden border-t-2 border-t-accent">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line-soft px-3 py-2 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <CalendarDays size={12} /> {stadium}
        </span>
        {live ? (
          <span>{ended ? '终场' : '进行中'} · 第 {liveMinute} 分钟</span>
        ) : (
          <span>{match.attendance.toLocaleString('zh-CN')} 名观众</span>
        )}
      </div>
      <div className={clsx('grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3', live ? 'py-3' : 'py-4')}>
        <p className={clsx('min-w-0 text-center text-sm font-medium', match.homeId === clubId ? 'text-accent' : 'text-text')}>
          {match.homeName}
        </p>
        <p
          data-testid="score-line"
          className={clsx('font-mono font-semibold tabular-nums text-text', live ? 'text-3xl' : 'text-4xl')}
        >
          {match.homeGoals} - {match.awayGoals}
        </p>
        <p className={clsx('min-w-0 text-center text-sm font-medium', match.awayId === clubId ? 'text-accent' : 'text-text')}>
          {match.awayName}
        </p>
      </div>
      {live ? null : (
        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-line-soft px-3 py-2 text-xs text-muted">
          <span>全场结束</span>
          <span className="flex items-center gap-1">
            <Award size={12} className="text-gold" /> 最佳：{match.motmName}（{formatRating(match.motmRating)}）
          </span>
        </div>
      )}
    </section>
  )
}
