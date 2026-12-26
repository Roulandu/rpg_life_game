import { personalAssetTerms, type WorldState } from '../domain'

/**
 * v10 的财务只会「周日一次算清」：既没有待入账，也没有投资账本。
 * 补成零待入账 + 空账本，不折现、不动余额——旧档这一周还没累计过的开销，本来就还没发生。
 */
export function migrateFinance(world: WorldState): void {
  const finance = world.finance
  finance.pendingIncome ??= 0
  finance.pendingExpenses ??= 0
  finance.investments ??= []
}

/** v30 及以前用日期和品种拼接编号，同一天同类持仓可能共用编号。 */
export function migrateHoldings(w: WorldState) {
  const lots = w.finance.investments
  const reserved = new Set(lots.map(item => item.id))
  const seen = new Set<string>()
  let suffix = 0
  for (const item of lots) {
    const match = /^inv:(\d+):\d+:\d+:[a-z]+(?::legacy:\d+)?$/.exec(item.id)
    item.openedSeason = match ? Number(match[1]) : w.season
    if (seen.has(item.id)) {
      const base = item.id
      do { item.id = base + ':legacy:' + ++suffix } while (reserved.has(item.id))
    }
    seen.add(item.id)
  }
}
export function migrateAssets(w: WorldState) {
  const items: NonNullable<WorldState['finance']['personalAssets']> = []
  w.finance.personalAssets = items
  w.finance.assets = w.finance.assets.filter((name, index) => {
    const kind = name === '一辆跑车' ? 'car' : name === '一套小公寓' ? 'apartment' : null
    if (!kind) return true
    items.push({ id: 'legacy:asset:' + index, kind, value: personalAssetTerms(kind)!.cost })
    return false
  })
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
