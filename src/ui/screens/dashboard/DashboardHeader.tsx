import { useNavigate } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { POSITION_LABELS, displayName, overall } from '../../../domain'
import type { Club, League, Player, WorldState } from '../../../domain'
import { formatSeasonLabel } from '../../../lib'
import { selectionAdvice } from '../../../store'
import { ThemeToggle } from '../../components/ThemeToggle'

export function DashboardHeader({
  world,
  user,
  club,
  league,
  position,
}: {
  world: WorldState
  user: Player
  club: Club
  league: League
  position: number
}) {
  const navigate = useNavigate()

  const status = world.retired ? '已退役' : selectionAdvice(world).role
  const action = world.lastMatch?.status === 'live'
  const first = world.week === 1 && world.day === 1
  const scene = action ? 'touchline' : first || user.injury || user.fitness < 45 ? 'locker' : ''
  return (
    <header className="mb-3" data-dashboard-block="header">
      <div className="mb-2 flex items-center justify-between pr-12 lg:pr-0">
        <p className="text-sm font-bold">{formatSeasonLabel(world.season)} · 第 {world.week} 周</p>
        <div className="flex">
          <ThemeToggle />
          <button type="button" className="btn-ghost min-w-11 px-2" aria-label="设置" onClick={() => navigate('/settings')}>
            <Settings size={18} />
          </button>
        </div>
      </div>
      <div className={`training-ground ${scene} rounded-2xl p-4 lg:p-6`}>
        <div className="max-w-[75%]">
          <p className="text-xs font-bold text-lime-200">{club.nameZh} · {status}</p>
          <h1 className="my-1 text-3xl font-black">{displayName(user)}</h1>
          <p className="text-sm">{POSITION_LABELS[user.position]} · {user.age} 岁 · 能力 {overall(user).toFixed(1)}</p>
          <p className="mt-1 text-xs">{league.nameZh} · {world.week === 1 ? '揭幕周' : `第 ${position || '—'} 名`}</p>
        </div>
      </div>
      <dl className="mt-2 grid grid-cols-4 divide-x divide-line text-center text-xs text-muted lg:hidden">
        {Object.entries({ 体能: user.fitness, 士气: user.morale, 锐度: user.sharpness, 状态: user.form }).map(([label, value]) =>
          <div key={label} className="flex items-center justify-center gap-1">
            <dt>{label}</dt><dd className="text-base font-bold text-text">{Math.round(value)}</dd>
          </div>)}
      </dl>
    </header>
  )
}
