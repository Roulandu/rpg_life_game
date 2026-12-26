import type { WorldState } from '../domain'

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