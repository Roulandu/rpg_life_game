import { useState } from 'react'
import { moveById, overall, MOVE_PROGRESS_PER_LEVEL } from '../../../domain'
import clsx from 'clsx'
import { moveSlotHint, specializationCandidates } from './moveView'
import type { Player } from '../../../domain'

interface MoveSlotPickerProps {
  user: Player
  active: string | null
  onSelect: (moveId: string | null) => void
}

function slotClass(selected: boolean): string {
  return clsx(
    'min-h-[44px] rounded-xl border px-3 py-2 text-left transition',
    selected ? 'border-accent bg-accent/10' : 'border-line bg-card-2 hover:border-line',
  )
}

/** 周三特训槽：候选由数据包与位置决定，界面只负责点名。 */
export function MoveSlotPicker({ user, active, onSelect }: MoveSlotPickerProps) {
  const candidates = specializationCandidates(user)
  const [all, setAll] = useState(false)
  const shortlist = candidates.filter((m, i) => i < 5 || m.id === active || user.moves?.some(x => x.moveId === m.id))

  return (
    <section>
      <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">周三特训</p>
      <p className="mb-2 text-[10px] leading-relaxed text-muted">
        每周三练选中的那一招，攒满 {MOVE_PROGRESS_PER_LEVEL} 格就入门或升一级。
      </p>
      {active && <Forecast user={user} id={active} />}
      {candidates.length > 5 && (
        <button type="button" className="mb-2 min-h-11 w-full text-left text-sm font-semibold text-accent"
          aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? '收起列表' : `全部特训 · ${candidates.length} 项，已按位置筛选`}
        </button>
      )}
      <div className={all ? 'max-h-64 overflow-y-auto' : ''}>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" aria-pressed={active === null} className={slotClass(active === null)} onClick={() => onSelect(null)}>
            不练绝技
          </button>
          {(all ? candidates : shortlist).map((move) => (
            <button
              key={move.id}
              type="button"
              aria-pressed={active === move.id}
              className={slotClass(active === move.id)}
              onClick={() => onSelect(move.id)}
            >
              <span className="block truncate text-xs font-semibold text-text">{move.nameZh}</span>
              <span className="mt-0.5 block truncate text-[10px] leading-relaxed text-muted">
                {moveSlotHint(move, user)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Forecast({ user, id }: { user: Player; id: string }) {
  const move = moveById(id)
  const record = user.moves?.find(m => m.moveId === id)
  const level = record?.level ?? 0
  const next = move?.levels[level]
  if (!move || !next) return null
  const gain = user.injury ? '伤停暂停' : '基础 +1 格，完成特训 +1 经验'
  return <p className="mb-2 rounded-xl bg-card-2 p-3 text-sm" aria-live="polite">
    {move.nameZh} · 预计收益 {gain}。当前 {level} 级，{record?.progress ?? 0} / {MOVE_PROGRESS_PER_LEVEL} 格。
    升级需要综合能力 {next.minOverall}，当前 {overall(user)}。
  </p>
}
