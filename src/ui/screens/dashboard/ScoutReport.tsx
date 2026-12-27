import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { scoutReport, STYLE_LABELS, type Club, type WorldState } from '../../../domain'

function advice(shift: number, games: number) {
  if (games < 2) return '还需要更多出场记录。对手暂时按常规阵型防守。'
  if (!shift) return '近期单干与传球接近，对手暂未针对某一路线。'
  return shift < 0
    ? '对手会夹击持球人。用撞墙传切吸引第二名后卫，再把球分到远端。'
    : '对手会封锁传球线路。利用盯人留下的空当，带球突破或直接射门。'
}

export function ScoutReport({ world, opponent }: { world: WorldState; opponent: Club }) {
  const [open, setOpen] = useState(false)
  const { games, shots, passes, shift } = scoutReport(world, opponent)
  const tactic = shift < 0 ? '夹击持球人' : shift > 0 ? '封锁传球' : '常规防守'
  return (
    <div className="border-t border-line-soft px-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-left text-xs">
        <span className="font-semibold text-text">球探报告</span>
        <span className="ml-auto text-teal">{tactic}</span>
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="mb-3 space-y-2 rounded-xl bg-card-2 p-3 text-xs leading-relaxed">
        <p className="font-medium">{opponent.nameZh} · {STYLE_LABELS[opponent.style]}</p>
        <p className="text-muted">近 {games} 场出场 · 单干 {shots} 次 · 传球 {passes} 次</p>
        <p>{advice(shift, games)}</p>
        {shift !== 0 && <div className="flex flex-wrap gap-2 font-medium">
          <span className="text-teal">{shift < 0 ? '传切' : '突破与射门'} +{Math.abs(shift)}%</span>
          <span className="text-gold">{shift < 0 ? '突破与射门' : '传切'} −{Math.abs(shift)}%</span>
        </div>}
        <p className="text-[11px] text-dim">观察最近 5 次出场的运动战选择。至少 2 场、相差 3 次才会针对，实际成功率以临场选项为准。</p>
      </div>}
    </div>
  )
}
