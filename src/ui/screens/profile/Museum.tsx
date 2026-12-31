import { Yearbook } from '../../components/SeasonTurns'
import { useState } from 'react'
import { Award, ChevronDown, CircleDot, Film, Flag, Shirt, Trophy } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { museumItems, type Exhibit, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'
import { GoldenCeremony } from '../../components/GoldenCeremony'
import { ShirtExchange } from '../matchday/ShirtExchange'
import { MatchBallDetail } from './MatchBallDetail'
import { CareerFilm } from './CareerFilm'

const tabs = { cup: '奖杯', medal: '奖牌与个人奖', milestone: '里程碑', shirt: '球衣', ball: '纪念球' }
const icons = { cup: Trophy, medal: Award, milestone: Flag, shirt: Shirt, ball: CircleDot }
type Kind = Exhibit['kind']

function lockedForMatch(world: WorldState) {
  return !!world.pendingDayPlan || world.lastMatch?.status === 'live'
}

function Shelf({ world, rows }: { world: WorldState; rows: Exhibit[] }) {
  const [tab, setTab] = useState<Kind>(rows[0]?.kind ?? 'cup')
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const items = rows.filter(r => r.kind === tab)
  const memory = world.office?.museum
  const locked = memory?.season === world.season
  const featured = rows.find(r => r.id === memory?.featured)
  const canRemember = !locked && !world.retired
  const disabled = busy || lockedForMatch(world)
  const Icon = icons[tab]
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        {(Object.keys(tabs) as Kind[]).map(key => <button type="button" key={key} aria-pressed={key === tab}
          className="min-h-11 grow rounded-xl border border-line px-1 aria-pressed:border-teal aria-pressed:text-teal"
          onClick={() => setTab(key)}>{tabs[key]} · {rows.filter(i => i.kind === key).length}</button>)}
      </div>
      {featured && <p className="text-teal">{locked ? '本季已重温' : '上次重温'} · {featured.title}</p>}
      {canRemember && <p className="text-muted">每季可重温一件藏品，士气 +2，最高 100。</p>}
      {!items.length && <p className="py-2 text-muted">暂无记录。赛季结束时收录奖项，出场和进球可解锁里程碑。</p>}
      <div className={items.length > 1 ? 'max-h-80 space-y-2 overflow-y-auto' : 'space-y-2'}>
        {items.map(r => <div className="card-soft flex items-center gap-2 p-3" key={r.id}>
          <Icon aria-hidden size={20} className="shrink-0 text-gold" />
          <div className="min-w-0 flex-1">
            <strong>{r.season} · {r.title}</strong>
            <p className="mt-1 leading-relaxed text-muted">{r.detail}</p>
            {r.ball && <MatchBallDetail ball={r.ball} />}
          </div>
          {canRemember && <button type="button" className="btn-secondary shrink-0 px-2 text-xs"
            aria-label={'重温 ' + r.season + ' ' + r.title} disabled={disabled}
            onClick={() => void act({ type: 'remember', id: r.id })}>重温</button>}
        </div>)}
      </div>
    </div>
  )
}

export function Museum({ world }: { world: WorldState }) {
  const location = useLocation()
  const [open, setOpen] = useState(location.search === '?museum')
  const [film, setFilm] = useState(false)
  const rows = museumItems(world)
  return (
    <section className="card mb-3 px-4 py-2 text-xs">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left">
        <Trophy size={16} className="text-gold" />
        <span className="section-title">荣誉室</span>
        <span className="ml-auto text-teal">{rows.length} 件藏品</span>
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mb-2 space-y-3">
        <button type="button" className="btn-primary w-full" onClick={() => setFilm(true)}>
          <Film size={16} />播放生涯纪录片
        </button>
        <Yearbook world={world} />
        <GoldenCeremony />
        <ShirtExchange world={world} />
        <Shelf rows={rows} world={world} />
      </div>}
      {film && <CareerFilm world={world} close={() => setFilm(false)} />}
    </section>
  )
}
