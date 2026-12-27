import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { overall, trackedPlayer, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'
import { Card } from '../../components/Card'

function Entries({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div className="mt-3 border-t border-line pt-3">
      <h4 className="text-xs font-semibold text-text">{title}</h4>
      {items.map((entry, i) => <p key={i} className="mt-1 text-[11px] leading-relaxed text-muted">{entry}</p>)}
    </div>
  )
}

function NextMeeting({ world, club }: { world: WorldState; club?: string }) {
  if (!club || club === world.clubId) return null
  const next = Object.values(world.fixtures)
    .filter(f => f.status === 'scheduled' && f.season === world.season && [f.homeId, f.awayId].includes(club) &&
      [f.homeId, f.awayId].includes(world.clubId))
    .sort((a, b) => a.week - b.week || (a.day ?? 7) - (b.day ?? 7))[0]
  return next ? <p>下次交手 · 第 {next.week} 周。赛前可在训练计划选择恢复调整和休息，争取登场。</p> : null
}

function Challenge({ world }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const r = world.office?.rival
  if (!r || r.retired || world.retired) return null
  return (
    <div className="mt-3 text-xs leading-relaxed text-muted">
      <p>下一次同场，赢下比赛且评分达到 7 分，自信 +3。未达成则自信 −1。</p>
      <button type="button" disabled={!!r.challenge || busy || world.lastMatch?.status === 'live'}
        className="btn-secondary mt-2 min-h-11 w-full" onClick={() => void act({ type: 'rivalChallenge' })}>
        {r.challenge ? '已约战 · 等待下次同场' : '发起同场挑战'}
      </button>
    </div>
  )
}

export function RivalCard({ world }: { world: WorldState }) {
  const [expanded, setExpanded] = useState(false)
  const r = world.office?.rival
  if (!r) return null
  const p = r.retired ? undefined : trackedPlayer(world, r.id)
  const club = p?.clubId === world.clubId ? '同队 · ' + r.club : r.club
  return (
    <Card className="mb-4">
      <button type="button" className="flex min-h-11 w-full items-center gap-2 text-left"
        aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span className="text-sm font-semibold">一生之敌</span>
        <span className="ml-auto text-sm font-medium text-teal">{r.name}</span>
        <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />
      </button>
      <p className="text-xs text-muted">{r.country} · {club} · {p ? p.age + ' 岁' : r.retired + ' 年退役'}</p>
      {expanded && <div className="mt-3">
        <div className="space-y-1.5 rounded-xl bg-card-2 p-3 text-xs leading-relaxed">
          <p className="text-teal">交锋战绩 · {r.wins} 胜 {r.draws} 平 {r.losses} 负</p>
          <p>俱乐部并肩 {r.together} 场 · 国家队并肩 {r.national} 场</p>
          <NextMeeting world={world} club={p?.clubId} />
          <p>{r.since} 年初识 · 当时能力 {r.initial}</p>
          {p && <p>当前能力 · 你 {overall(world.players[world.playerId])} / 对方 {overall(p)}</p>}
        </div>
        {!r.meetings.length && <p className="mt-2 text-xs text-muted">双方登场后记录首次交锋或合作。</p>}
        <Challenge world={world} />
        <Entries title="最近同场" items={r.meetings} />
        <Entries title="个人与球队荣誉" items={r.honors} />
        <Entries title="转会履历" items={r.transfers} />
      </div>}
    </Card>
  )
}
