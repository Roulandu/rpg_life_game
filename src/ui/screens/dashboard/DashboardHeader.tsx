import { ComicFrame } from '../ComicFrame'
import { useNavigate } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { POSITION_LABELS, displayName, overall } from '../../../domain'
import type { Club, League, Player, WorldState } from '../../../domain'
import { formatSeasonLabel } from '../../../lib'
import { selectionAdvice } from '../../../store'
import { ThemeToggle } from '../../components/ThemeToggle'

function NextLevel({ player, week }: { player: Player; week: number }) {
  const score = overall(player)
  const goal = score < 60 ? [60, '崭露头角'] : score < 75 ? [75, '优秀球员'] : [85, '世界级']
  if (score >= 85) return <p className="mt-2 text-xs font-bold text-lime-200">世界级 · 冲击个人最高荣誉</p>
  const next = Math.ceil(week / 4) * 4
  const cycle = next > 38 ? '下赛季第 4 周' : '第 ' + next + ' 周'
  return <p className="mt-2 text-xs font-bold text-lime-200">
    距{goal[1]} {(Number(goal[0]) - score).toFixed(1)} 分{player.age <= 25 && ' · ' + cycle + '突破'}
  </p>
}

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
  const scene = action ? 'goal' : user.injury || status === '暂未入选' ? 'bench' : 'tunnel'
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
      <div className="panel-ink rounded-2xl p-4 lg:p-6">
        <ComicFrame scene={scene} focus="xMidYMin" />
        <div className="max-w-[75%]">
          <p className="text-xs font-bold text-lime-200">{club.nameZh} · {status}</p>
          <h1 className="my-1 text-3xl font-black">{displayName(user)} <span className="text-lg italic">#{world.office?.shirts?.byId[user.id]}</span></h1>
          <p className="text-sm">{POSITION_LABELS[user.position]} · {user.age} 岁 · 能力 {overall(user).toFixed(1)}</p>
          <p className="mt-1 text-xs">{league.nameZh} · {world.week === 1 ? '揭幕周' : `第 ${position || '—'} 名`}</p>
          {!world.retired && <NextLevel player={user} week={world.week} />}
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
