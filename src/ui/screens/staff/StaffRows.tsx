import { serviceLabel, sessionAvailable, staffWait, STAFF_ROLE_SPECS } from '../../../domain'
import type { StaffCandidate, StaffMember } from '../../../domain'
import { useGameStore } from '../../../store'
import { formatMoney } from '../../../lib'

/** 候选人一行：中文名主导，价格与动作靠右；不可雇时不留死按钮，直接把原因写成一句话。 */
export function CandidateRow({
  candidate,
  taken,
  affordable,
  onHire,
}: {
  candidate: StaffCandidate
  taken: boolean
  affordable: boolean
  onHire: (candidateId: string) => void
}) {
  const label = STAFF_ROLE_SPECS[candidate.role].label
  const world = useGameStore(s => s.world)!
  const act = useGameStore(s => s.actOnCareer)
  const waiting = staffWait(world, candidate.id)
  const quote = Math.round(candidate.weeklyCost * 0.9)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft px-4 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-[13px] text-text">{candidate.nameZh}</p>
        <p className="mt-0.5 truncate text-[10px] text-dim">
          {label} · 水平 {candidate.quality} · 周薪 {formatMoney(candidate.weeklyCost)}
        </p>
      </div>
      {taken ? (
        <span className="chip shrink-0">已有{label}</span>
      ) : waiting ? (
        <span className="chip">暂停洽谈 · 余 {waiting} 天</span>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {affordable ? (
            <button type="button" className="btn-secondary min-h-11 px-3 text-xs" onClick={() => onHire(candidate.id)}>
              雇 {candidate.nameZh}
            </button>
          ) : <span className="chip">余额不够</span>}
          {world.finance.balance >= quote && <button type="button" className="btn-ghost min-h-11 px-3 text-xs"
            aria-label={'议价 ' + candidate.nameZh + ' · ' + formatMoney(quote)}
            onClick={() => void act({ type: 'staffTalk', id: candidate.id })}>议价 · {formatMoney(quote)}</button>}
        </div>
      )}
    </div>
  )
}

function StaffService({ member }: { member: StaffMember }) {
  const act = useGameStore(s => s.actOnCareer)
  const injured = useGameStore(s => Boolean(s.world?.players[s.world.playerId].injury))
  if (!sessionAvailable(member)) return null
  if (member.role === 'trainer' && injured) return <p>伤愈后可安排私教加练</p>
  return <button type="button" className="btn-secondary mt-2 min-h-11 px-3 text-xs"
    onClick={() => void act({ type: 'staffSession', id: member.id })}>{serviceLabel[member.role]}</button>
}

/** 在职成员把拉丁原名留在第二行：主界面读中文名，存档与合同仍用原名。 */
export function RosterRow({
  member,
  onRelease,
}: {
  member: StaffMember
  onRelease: (staffId: string) => void
}) {
  const act = useGameStore(s => s.actOnCareer)
  const weeks = member.contractWeeks ?? 0
  const balance = useGameStore(s => s.world!.finance.balance)
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-2.5 first:border-t-0">
      <div className="min-w-0">
        <p className="truncate text-[13px] text-text">{member.nameZh}</p>
        <p className="truncate font-mono text-[10px] text-dim">原名 {member.name}</p>
        <p className="mt-0.5 truncate text-[10px] text-muted">
          {STAFF_ROLE_SPECS[member.role].label} · 水平 {member.quality}
        </p>
        <p className="text-xs">合作 {member.serviceWeeks ?? 0} 周 · {weeks ? '保底期内' : '按周雇用'}</p>
        {weeks > 0 && <p className="text-xs">剩 {weeks} 周 · 解约补偿 {formatMoney(Math.min(weeks, 2) * member.weeklyCost)}</p>}
        <StaffService member={member} />
        {!weeks && !member.approached && <button type="button" disabled={balance < member.weeklyCost}
          className="btn-secondary mt-2 min-h-11 px-3 text-xs" onClick={() => void act({ type: 'renewStaff', id: member.id })}>
          续聘 12 周 · 奖金 {formatMoney(member.weeklyCost)}
        </button>}
        {member.approached && <button type="button" disabled={balance < member.weeklyCost} className="btn-secondary mt-2 min-h-11 px-3 text-xs"
          onClick={() => void act({ type: 'retain', id: member.id })}>
          周日前留任 · {formatMoney(member.weeklyCost)}
        </button>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="chip font-mono">{formatMoney(member.weeklyCost)}</span>
        <button
          type="button"
          className="btn-ghost min-h-11 px-3 text-[12px] text-danger"
          onClick={() => onRelease(member.id)}
        >
          解雇 {member.nameZh}
        </button>
      </div>
    </li>
  )
}
