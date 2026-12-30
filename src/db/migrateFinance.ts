import { type WorldState } from '../domain'

/**
 * v10 的财务只会「周日一次算清」：既没有待入账，也没有投资账本。
 * 补成零待入账 + 空账本，不折现、不动余额——旧档这一周还没累计过的开销，本来就还没发生。
 */
export function migrateFinance(world: WorldState): void {
  const finance = world.finance
  finance.pendingIncome ??= 0
  finance.pendingExpenses ??= 0
}

/** 旧流水被截断过，只有原始总额和税额可以可靠确认。 */
export function migrateCashFlow(w: WorldState) {
  const f = w.finance
  for (const row of f.statements ?? []) {
    row.details = { priorIncome: row.income, priorExpense: row.expense - row.tax, tax: row.tax }
  }
  if (f.pendingIncome || f.pendingExpenses) {
    f.pendingSplit = { staff: 0, sponsorship: 0, priorIncome: f.pendingIncome,
      priorExpense: Math.max(0, f.pendingExpenses - (f.pendingTax ?? 0)) }
  }
}
