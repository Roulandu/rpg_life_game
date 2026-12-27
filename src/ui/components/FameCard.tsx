import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { fameOptions, type Fame, type FameChoice, type WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import { useGameStore } from '../../store'

const actions: Record<FameChoice, string> = {
  quiet: '低调生活', star: '商业巨星', attend: '出席商业活动 · 体能 −8',
  shield: '保护隐私 · 媒体 −2', help: '资助 £250', decline: '婉拒求助',
}

function due(week: number) {
  return Math.floor(week / 38) + ' 赛季第 ' + (week % 38 + 1) + ' 周日'
}

function Obligations({ data }: { data: Fame }) {
  return <>
    {data.duty && <div className="card-soft space-y-1 p-3">
      <p className="font-semibold">商业活动 · {due(data.duty.due)}截止</p>
      <p>净出场费 {formatMoney(data.duty.fee)}，需要体能 15。缺席会损失 4 点媒体声望和 3 点品牌兴趣。</p>
    </div>}
    {data.request && <div className="card-soft space-y-1 p-3">
      <p className="font-semibold">亲友求助 · {due(data.request)}截止</p>
      <p>亲友想请你资助社区球队的客场路费。帮忙需要 £250，家人信任 +5。婉拒不扣信任，逾期不回复 −4。</p>
    </div>}
  </>
}

function Details({ world, d }: { world: WorldState; d: Fame }) {
  const act = useGameStore(s => s.actOnCareer)
  return <div className="space-y-2 pb-3 text-xs leading-relaxed">
    <p>低调生活减少曝光，每周恢复隐私和士气。商业巨星每四周有一次额外品牌活动，曝光更高，也更容易失去私人空间。</p>
    <p>每四周可调整一次，先处理未结活动。周末隐私低于 25 会消耗士气和体能。每周可隐藏一次行程，隐私 +20、曝光 −8。</p>
    <p className="text-teal">已出席 {d.done} 次 · 缺席 {d.missed} 次 · 品牌兴趣 {world.office?.publicity?.interest ?? 0}</p>
    <Obligations data={d} />
    <div className="flex flex-wrap gap-2">
      {fameOptions(world).map(id => <button key={id} className="btn-secondary min-h-11"
        onClick={() => void act({ type: 'fame', id })}>{actions[id]}</button>)}
    </div>
    {d.history.slice(0, 4).map((text, i) => <p className="text-muted" key={i}>{text}</p>)}
  </div>
}

export function FameCard({ world }: { world: WorldState }) {
  const [open, toggle] = useState(false)
  const d = world.office?.fame
  if (!d) return null
  return <section className="card mb-3 px-4 py-2">
    <button type="button" className="flex min-h-11 w-full flex-wrap items-center gap-2 text-left"
      aria-expanded={open} onClick={() => toggle(!open)}>
      <span className="section-title">公众形象</span>
      <span className="ml-auto text-xs text-teal">{d.route && actions[d.route] + ' · '}曝光 {d.exposure} · 隐私 {d.privacy}</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {!open && (d.duty || d.request) && <p className="pb-2 text-xs text-warn">待处理 · {d.duty && '品牌活动 '}{d.request && '亲友求助'}</p>}
    {open && <Details world={world} d={d} />}
  </section>
}
