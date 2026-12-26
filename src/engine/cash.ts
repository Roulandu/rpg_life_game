import type { Finance } from '../domain'

/** 单位为便士，收入先还欠款。现金扣减与欠款增加不能重复记流水。 */
export function settleCash(finance: Finance, change: number): void {
  const net = finance.balance - (finance.debt ?? 0) + change
  finance.balance = Math.max(0, net)
  finance.debt = Math.max(0, -net)
}
