import { useState } from 'react'
import { ChevronDown, Landmark } from 'lucide-react'
import { ceremonies, wallProgress, type Ceremony, type WallEntry, type WorldState } from '../../../domain'
import { useGameStore } from '../../../store'

function Plaque({ row }: { row: WallEntry }) {
  return <article className="card-soft space-y-1 p-3">
    <h3 className="font-semibold">{row.name} · {row.team}</h3>
    <p>{row.season} 入墙 · {row.years} 季 {row.apps} 场 · 参与 {row.contributions} 球 · {row.titles} 冠</p>
    <p className="text-muted">入选时均分 {row.rating} · 球迷支持 {row.support}</p>
    {row.number && <p className="font-semibold text-teal">已封存 · {row.number} 号球衣</p>}
    {row.stand && <p className="font-semibold text-teal">{row.stand}</p>}
  </article>
}

function Progress({ world }: { world: WorldState }) {
  const p = wallProgress(world)
  const act = useGameStore(s => s.actOnCareer)
  const busy = useGameStore(s => s.busy)
  const number = world.office?.shirts?.byId[world.playerId]
  const labels: Record<Ceremony, string> = {
    join: '接受传奇荣誉', seal: '封存 ' + number + ' 号球衣', stand: '以我的名字命名看台',
  }
  return <>
    <p className="font-semibold">{world.clubs[world.clubId].nameZh} · {p.years} 季 · {p.apps} 场联赛</p>
    <p className="text-teal">参与 {p.contributions} 球 · 均分 {p.rating} · {p.titles} 冠 · 球迷支持 {p.support}</p>
    <p>至少 4 季、90 场，球迷信任或球迷基础达到 45。另需俱乐部冠军、参与 20 球或均分 6.5，满足一项即可。</p>
    <p className="text-muted">只计在本队有出场的已结算赛季，跨队赛季不计。入墙后退役时满 120 场可永久封存最后的号码，满 6 季且达到 150 场可命名本队看台，每队一个。</p>
    <div className="flex flex-wrap gap-2">
      {ceremonies(world).map(id => <button className="btn-secondary min-h-11" key={id} disabled={busy}
        onClick={() => void act({ type: 'legend', id })}>{labels[id]}</button>)}
    </div>
  </>
}

export function LegendWall() {
  const [open, toggle] = useState(false)
  const world = useGameStore(s => s.world)
  const wall = world?.office?.wall
  if (!world || !wall) return null
  return <section className="card mb-3 px-4 py-2">
    <button className="flex min-h-11 w-full flex-wrap items-center gap-2 text-left" aria-expanded={open}
      onClick={() => toggle(!open)}>
      <Landmark size={16} className="text-gold" />
      <span className="section-title">俱乐部传奇墙</span>
      <span className="ml-auto text-xs text-teal">{wall.length} 项荣誉</span>
      <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
    </button>
    {open && <div className="space-y-2 pb-3 text-xs leading-relaxed">
      <Progress world={world} />
      {wall.map(row => <Plaque key={row.player + ':' + row.club} row={row} />)}
    </div>}
  </section>
}
