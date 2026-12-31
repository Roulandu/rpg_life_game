import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { activePartner, chemistry, selectLineup, type Partnership, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

function PairStats({ pair, world }: { pair: Partnership; world: WorldState }) {
  const level = chemistry(pair)
  const status = world.retiredPlayers?.[pair.id] ? '已退役' : pair.apart ? '已分队' : level >= 30 ? '黄金连线已解锁' : '合练中'
  return (
    <div className="card-soft mt-2 p-3 text-xs">
      <div className="flex flex-wrap justify-between gap-1">
        <span className="font-medium text-text">{pair.name} · {status}</span>
        <span className="text-teal">默契 {level}/100</span>
      </div>
      <div className="my-2 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-teal" style={{ width: level + '%' }} />
      </div>
      {level >= 60 && world.players[world.playerId].position !== 'GK' && <p className="mb-1 text-teal">交叉换位已解锁 · 同场时搭档可为你做球</p>}
      {world.players[pair.id]?.injury && <p>搭档伤停，复出后再一起训练。</p>}
      <p className="text-muted">合练 {pair.training} 天 · 同场 {pair.games} 场 · 连线 {pair.links} 球 · 重逢 {pair.reunions} 次</p>
    </div>
  )
}

function lockedForMatch(world: WorldState) {
  return !!world.pendingDayPlan || world.lastMatch?.status === 'live' || !!world.retired
}

function PartnerPicker({ world }: { world: WorldState }) {
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const club = world.clubs[world.clubId]
  const starters = selectLineup(club, world.players, { forcePlayerId: world.playerId })
  const squad = club.squadIds.map(id => world.players[id]).filter(p => !p.isUser && p.position !== 'GK')
  const [id, setId] = useState(world.office?.duo?.active ?? '')
  const locked = busy || lockedForMatch(world)
  const value = squad.some(p => p.id === id) ? id : ''
  return (
    <div className="mt-3 grid gap-2">
      <label htmlFor="partner" className="text-xs text-muted">合练队友</label>
      <select className="input min-h-11 min-w-0" id="partner" disabled={locked}
        value={value} onChange={e => setId(e.target.value)}>
        <option value="">选择一位队友</option>
        {squad.map(p => (
          <option key={p.id} value={p.id}>
            {p.nameZh} · {p.position} · {p.injury ? '伤停' : starters.includes(p) ? '预计首发' : '轮换'}
          </option>
        ))}
      </select>
      <button type="button" className="btn-secondary min-h-11" disabled={locked || !value || value === world.office?.duo?.active}
        onClick={() => void act({ type: 'partner', id: value })}>确认合练搭档</button>
    </div>
  )
}

export function PartnerCard({ world }: { world: WorldState }) {
  const [open, setOpen] = useState(false)
  const duo = world.office?.duo
  if (!duo) return null
  const active = activePartner(world)
  return (
    <section className="card mb-4 px-4 py-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left">
        <span className="section-title shrink-0">黄金搭档</span>
        <span className="ml-auto truncate text-xs text-teal">{active?.name ?? '选择合练队友'}</span>
        <ChevronDown size={16} className={open ? 'rotate-180' : ''} />
      </button>
      {active && <PairStats pair={active} world={world} />}
      {open && <div className="my-3">
        <p className="text-xs leading-relaxed text-muted">
          合练每天 +4，同场 +6，互相助攻每球 +4。默契达到 30 点，俱乐部同场时可在运动战中选择「黄金连线」。
          默契达到 60 点，非门将解锁「交叉换位」，搭档回做，你来射门。恢复课和伤停期间暂停合练，换搭档保留记录。
        </p>
        <PartnerPicker world={world} />
        {duo.pairs.filter(p => p !== active).map(p => <PairStats key={p.id} pair={p} world={world} />)}
      </div>}
    </section>
  )
}
