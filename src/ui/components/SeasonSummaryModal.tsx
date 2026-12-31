import { SeasonTurns } from './SeasonTurns'
import { useNavigate } from 'react-router-dom'
import { Award } from 'lucide-react'
import { useGameStore } from '../../store'
import { formatSeasonLabel } from '../../lib'
import { GoldenCeremony } from './GoldenCeremony'
import { Modal } from './Modal'
import { SeasonCover, SeasonMoments, SeasonOpening } from './SeasonCover'

export function SeasonSummaryModal() {
  const transition = useGameStore((state) => state.seasonTransition)
  const world = useGameStore((state) => state.seasonTransition ? state.world : null)
  const dismiss = useGameStore((state) => state.dismissSeason)
  const navigate = useNavigate()

  if (!transition) return null

  const { summary } = transition
  return (
    <Modal
      open
      dismissible={false}
      title={summary.season ? `${formatSeasonLabel(summary.season)} 赛季结束` : '赛季结束'}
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
      <SeasonCover season={transition} />
      <div className="-mx-5 grid grid-cols-4 gap-2 bg-card-2 px-4 py-3 text-center">
        <Stat label="出场" value={summary.appearances} />
        <Stat label="进球" value={summary.goals} />
        <Stat label="助攻" value={summary.assists} />
        <Stat label="评分" value={summary.averageRating > 0 ? summary.averageRating.toFixed(1) : '—'} />
      </div>

      <SeasonHonors awards={transition.awards} />
      {world && <SeasonTurns world={world} year={summary.season} />}
      <SeasonMoments key={summary.season} season={transition} world={world} />
      <GoldenCeremony key={`ceremony-${summary.season}`} season={summary.season} />
      <SeasonOpening season={transition} world={world} />
    </Modal>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="font-mono text-lg font-semibold tabular-nums text-text">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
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
