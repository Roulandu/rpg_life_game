import type { CashFlow, PendingSplit } from './cashFlow'

export interface FinanceLedgerEntry {
  week: number
  season: number
  type: 'wage' | 'bonus' | 'expense' | 'sponsor' | 'transfer' | 'purchase' | 'investment' | 'other'
  amount: number
  label: string
}

export interface Statement {
  details?: CashFlow
  season: number
  year: number
  month: number
  income: number
  expense: number
  tax: number
}

export interface Finance {
  statements?: Statement[]
  pendingTax?: number
  pendingSplit?: PendingSplit
  balance: number
  debt?: number
  weeklyWage: number
  weeklyExpenses: number
  /** 本周已挣但尚未入账的钱，周日结算时清零。 */
  pendingIncome: number
  /** 本周已花但尚未入账的钱，周日结算时清零。 */
  pendingExpenses: number
  ledger: FinanceLedgerEntry[]
  sponsorships: { name: string; weekly: number; endSeason: number }[]
}
