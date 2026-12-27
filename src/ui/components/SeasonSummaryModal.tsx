import { useNavigate } from 'react-router-dom'
import { Award, TrendingDown, TrendingUp } from 'lucide-react'
import { useGameStore } from '../../store'
import { formatSeasonLabel } from '../../lib'
import { GoldenCeremony } from './GoldenCeremony'
import { Modal } from './Modal'

export function SeasonSummaryModal() {
  const transition = useGameStore((state) => state.seasonTransition)
  const dismiss = useGameStore((state) => state.dismissSeason)
  const navigate = useNavigate()

  if (!transition) return null

  const { summary } = transition
  return (
    <Modal
      open
      dismissible={false}
      title={summary.season ? `${formatSeasonLabel(summary.season)} 赛季结束` : '赛季结束'}
      description={`${summary.clubName} · 联赛第 ${summary.leaguePosition || '—'} 名`}
      onClose={dismiss}
      footer={
        <div className="flex flex-col gap-2">
          {transition.retired ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                dismiss()
                navigate('/timeline')
              }}
            >
              查看生涯时间线
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={dismiss}>
              开始 {formatSeasonLabel(transition.newSeason)} 赛季
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={dismiss}>
            关闭
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-4 gap-2 rounded-2xl border border-line-soft bg-card-2/80 p-3 text-center">
        <Stat label="出场" value={summary.appearances} />
        <Stat label="进球" value={summary.goals} />
        <Stat label="助攻" value={summary.assists} />
        <Stat label="评分" value={summary.averageRating > 0 ? summary.averageRating.toFixed(1) : '—'} />
      </div>

      <SeasonHonors awards={transition.awards} />
      <GoldenCeremony season={summary.season} />

      <SeasonNotes promoted={transition.promoted} relegated={transition.relegated}
        retired={transition.retired} note={summary.note} />
    </Modal>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="font-mono text-lg font-semibold tabular-nums text-text">{value}</p>
      <p className="mt-0.5 text-[10px] text-dim">{label}</p>
    </div>
  )
}

function SeasonHonors({ awards }: { awards: string[] }) {
  const titles = awards.filter(a => a !== '金球奖')
  if (!titles.length) return null
  return <div className="mt-3 flex flex-wrap gap-1.5">
    {titles.map(title => <span key={title} className="chip border-gold/30 text-gold">
      <Award size={12} /> {title}
    </span>)}
  </div>
}

type Notes = { promoted: boolean; relegated: boolean; retired: boolean; note?: string }

function SeasonNotes({ promoted, relegated, retired, note }: Notes) {
  return <div className="mt-4 space-y-2 text-xs leading-relaxed text-muted">
    {promoted && <p className="flex items-center gap-1.5 text-accent">
      <TrendingUp size={14} /> 你和球队一起升级了。
    </p>}
    {relegated && <p className="flex items-center gap-1.5 text-danger">
      <TrendingDown size={14} /> 球队不幸降级。
    </p>}
    {retired ? <p className="text-gold">你宣布退役，球员生涯在这里画上句号。</p>
      : <p>新赛季赛程已经生成，合同、年龄与状态都会继续变化。</p>}
    {note && <p>{note}</p>}
  </div>
}
