import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { captainOrder, displayName, leadership, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

const roles = { captain: '队长', vice: '副队长' }
const duties = { rally: '鼓舞队友', discipline: '严明纪律' }

function isLocked(world: WorldState) {
  return !!world.retired || !!world.pendingDayPlan || world.lastMatch?.status === 'live'
}

export function CaptainCard({ world }: { world: WorldState }) {
  const [open, setOpen] = useState(false)
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const c = world.office?.captaincy
  if (!c) return null
  const { coach, mates, eligible } = leadership(world)
  const [first, second] = captainOrder(world).slice(0, 2).map(id => displayName(world.players[id]))
  const locked = busy || isLocked(world)
  const choose = (id: 'apply' | keyof typeof duties) => void act({ type: 'captain', id })
  return (
    <section className="card mb-4 px-4 py-2 text-xs">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left">
        <span className="section-title">队长袖标</span>
        <span className="ml-auto text-teal">{c.role ? '现任' + roles[c.role] : '本队出场 ' + c.apps + ' 次'}</span>
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mb-2 space-y-2 leading-relaxed">
        <p>队长 · {first}　副队长 · {second}</p>
        <p className="text-muted">生涯带队 {c.games} 场 · 佩戴 {c.minutes} 分钟</p>
        <div className="card-soft space-y-1 p-3">
          <p className="text-teal">出场 {c.apps} 次 · 教练信任 {Math.floor(coach)} · 队友信任 {Math.floor(mates)}</p>
          <p>副队长需在本队出场 6 次，教练和队友信任达到 60 和 45。</p>
          <p>队长需出场 12 次，信任达到 75 和 55。转会后重新竞争。</p>
        </div>
        {eligible && <button type="button" className="btn-secondary min-h-11 w-full" disabled={locked}
          onClick={() => choose('apply')}>申请担任{roles[eligible]}</button>}
        {c.role && <p>实际佩戴袖标后，鼓舞可使队友信任 +2、紧张 −2，严明纪律使教练信任 +3、队友紧张 +2。</p>}
        {c.duty ? <p className="text-teal">下次带队 · {duties[c.duty]}</p> : c.role && (
          <div className="flex gap-2">
            {(['rally', 'discipline'] as const).map(id => <button type="button" key={id} disabled={locked}
              className="btn-secondary min-h-11 flex-1" onClick={() => choose(id)}>{duties[id]}</button>)}
          </div>
        )}
      </div>}
    </section>
  )
}
