import { useNavigate } from 'react-router-dom'
import { MatchSound } from '../../components/MatchSound'
import { ArrowLeft } from 'lucide-react'
import type { MatchReport } from '../../../domain'
import { formatSeasonLabel } from '../../../lib'

export function MatchdayHeader({ title, match }: { title: string; match: MatchReport | null }) {
  const navigate = useNavigate()

  return (
    <div className="mb-2 flex items-center justify-between gap-1">
      <button type="button" aria-label="回到主页" className="btn-ghost -ml-2 px-2" onClick={() => navigate('/game')}>
        <ArrowLeft size={18} /> <span className="hidden sm:inline">回到主页</span>
      </button>
      <div className="flex grow flex-wrap items-center justify-between gap-1">
        <h1 className="text-base font-bold text-text sm:text-xl">{title}</h1>
        {match ? (
          <span className="chip">
            {formatSeasonLabel(match.season)} · 第 {match.week} 周
          </span>
        ) : null}
      </div>
      {match?.status === 'live' && <MatchSound key={match.fixtureId} home={match.homeGoals} away={match.awayGoals} />}
    </div>
  )
}
