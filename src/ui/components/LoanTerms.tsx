import type { WorldState } from '../../domain'
import { formatMoney } from '../../lib'

export function LoanTerms({ world }: { world: WorldState }) {
  const loan = world.office?.loan
  if (!loan) return null
  const parent = (world.loanHome?.clubs ?? world.clubs)[loan.parent]
  return (
    <div className="my-2 space-y-1 text-xs leading-relaxed">
      <p>租借至季末 · 母队 {parent.nameZh}</p>
      <p>母队承担 40% · 租入队承担 60%</p>
      <p>已分摊 {loan.days} 天 · 母队 {formatMoney(loan.parentPaid ?? 0)} · 租入队 {formatMoney(loan.hostPaid ?? 0)}</p>
      <p className="text-muted">保留原合同，窗口内可提前回归，期满自动归队。</p>
    </div>
  )
}

export function LoanOption({ world }: { world: WorldState }) {
  return (
    <p className="my-2 text-xs leading-relaxed text-muted">
      租借至季末 · 原周薪 {formatMoney(world.players[world.playerId].contract.wageWeekly)} · 母队 40% / 租入队 60%。
      无签字费或佣金，窗口内可提前归队。
    </p>
  )
}