import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { displayName, sealedNumbers, shirtOffer, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

const numbers = Array.from({ length: 99 }, (_, i) => i + 1)

function unavailable(world: WorldState) {
  return !!world.retired || !!world.pendingDayPlan || world.lastMatch?.status === 'live'
}

function ShirtChoice({ world }: { world: WorldState }) {
  const [number, select] = useState(0)
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const reg = world.office!.shirts!
  const names = new Map(Object.entries(reg.byId).map(([id, n]) => [n, displayName(world.players[id])]))
  const sealed = sealedNumbers(world.office?.wall, world.clubId)
  const owner = (n: number) => sealed.has(n) ? '传奇封存' : names.get(n) ?? '空号'
  const offer = shirtOffer(world, number)
  const locked = busy || unavailable(world)
  return (
    <div className="grid gap-2">
      <label htmlFor="shirt">选择球衣号码</label>
      <select id="shirt" className="input min-h-11 min-w-0" value={number} disabled={locked}
        onChange={e => select(Number(e.target.value))}>
        <option value={0} disabled>查看空号或寻找持有人</option>
        {numbers.map(n => <option key={n} value={n} disabled={sealed.has(n) || reg.byId[world.playerId] === n}>
          {n} 号 · {owner(n)}
        </option>)}
      </select>
      {offer?.holder && <div className="card-soft p-3">
        <p>{names.get(number)} · 协商分 {offer.score}/{offer.target}</p>
        <p className="text-muted">队友信任加本队出场次数，出场最多计 25 分。尚未结识时信任按 45 计。</p>
        <p className="text-teal">{offer.ready ? '愿意交换，你的原号码将交给对方。' : '对方会拒绝，熟识的队友还会增加 1 点紧张。'}</p>
      </div>}
      {offer && <button type="button" className="btn-secondary min-h-11 w-full" disabled={locked || offer.waiting}
        onClick={() => void act({ type: 'shirt', number, holder: offer.holder })}>
        {offer.waiting ? '下周再谈，也可选择空号' : (offer.holder ? '协商交换 ' : '注册 ') + number + ' 号'}
      </button>}
    </div>
  )
}

export function ShirtCard({ world }: { world: WorldState }) {
  const [open, setOpen] = useState(false)
  const reg = world.office?.shirts
  if (!reg) return null
  return (
    <section className="card mb-4 px-4 py-2 text-xs">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left">
        <span className="section-title">球衣号码</span>
        <span className="ml-auto text-teal">当前 {reg.byId[world.playerId]} 号</span>
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mb-2 space-y-2 leading-relaxed">
        <p className="text-muted">空号可直接注册，占用中的号码需要协商。每赛季可改一次，加盟新队后重选。</p>
        {reg.changed === world.season ? <p>本赛季已在本队选定号码</p> : <ShirtChoice world={world} />}
      </div>}
    </section>
  )
}
