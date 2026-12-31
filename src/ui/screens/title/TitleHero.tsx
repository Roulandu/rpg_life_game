import { ComicFrame } from '../ComicFrame'
import { ChevronRight, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '../../../store'
import { displayName } from '../../../domain'
import { formatMoneyShort, formatSeasonLabel } from '../../../lib'

export function TitleHero() {
  const navigate = useNavigate()
  const world = useGameStore((state) => state.world)
  const saves = useGameStore((state) => state.saves)
  const saveId = useGameStore((state) => state.saveId)
  const user = world?.players[world.playerId]
  const currentSummary = world ? saves.find((save) => save.id === saveId) : null

  return (
    <section className="panel-ink comic-cover flex flex-col justify-end">
      <ComicFrame scene="tunnel" focus="xMaxYMin" />
      <p className="comic-kicker mb-3">PITCH LIFE　/　球员生涯</p>
      <h1 className="text-4xl font-black leading-tight tracking-tight lg:text-5xl">
        走出通道，<br />轮到你上场。
      </h1>
      <p className="mt-3 max-w-64 text-sm text-white/90">从第一次合练到最后一场告别赛，<br />每个决定都由你来做。</p>
      <div className="mt-6 max-w-sm flex flex-col gap-2">
        {!world && <button className="btn-primary w-full" onClick={() => navigate('/academy?story=1')}>从青训开始 · 新手引导</button>}
        <button className="btn-secondary w-full" onClick={() => navigate('/academy')}>青训试训 · 试玩关键攻防</button>
        {world ? (
          <button type="button" className="btn-primary w-full" onClick={() => navigate('/game')}>
            继续生涯
            <ChevronRight size={16} />
          </button>
        ) : null}
        <button
          type="button"
          className="btn-secondary w-full"
          onClick={() => navigate('/create')}
        >
          <Plus size={16} />
          新建生涯
        </button>
      </div>
      {world && user ? (
        <p className="mt-3 text-xs text-white">
          {displayName(user)} · {world.clubs[world.clubId]?.nameZh} · {formatSeasonLabel(world.season)} 第 {world.week} 周
          {currentSummary ? ` · ${formatMoneyShort(world.finance.balance)}` : ''}
        </p>
      ) : null}
    </section>
  )
}
