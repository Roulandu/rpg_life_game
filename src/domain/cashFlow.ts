import { z } from 'zod'
import type { Finance, FinanceLedgerEntry, Statement } from './finance'

const incoming = {
  salary: '工资', sponsorship: '赞助', signing: '签字费', bonus: '奖金', sale: '资产出售',
  investmentIn: '投资回款与收益', otherIncome: '其他收入', priorIncome: '升级前未分类收入',
}
const outgoing = {
  tax: '税费', living: '生活费', staff: '团队薪酬', staffContract: '团队合同费用', commission: '经纪人佣金',
  acquisition: '资产购入', maintenance: '养护费', investmentOut: '投资开仓', penalty: '代言违约金',
  activity: '场外活动', otherExpense: '其他支出', priorExpense: '升级前未分类支出',
}

export const flowLabels = { ...incoming, ...outgoing }
export type FlowKey = keyof typeof flowLabels
export type CashFlow = Partial<Record<FlowKey, number>>
export const flowKeys = Object.keys(flowLabels) as FlowKey[]
export const flowSchema = z.partialRecord(z.enum(flowKeys), z.number().int().nonnegative())
const amount = z.number().nonnegative()
export const pendingSchema = z.object({ staff: amount, sponsorship: amount, priorIncome: amount, priorExpense: amount })
export type PendingSplit = z.infer<typeof pendingSchema>

export function summarizeFlows(parts: CashFlow) {
  let income = 0
  let expense = 0
  for (const key of flowKeys) {
    if (Object.hasOwn(incoming, key)) income += parts[key] ?? 0
    else expense += parts[key] ?? 0
  }
  return { income, expense, tax: parts.tax ?? 0 }
}

export function sumFlows(rows: CashFlow[]): CashFlow {
  const result: CashFlow = {}
  for (const row of rows) {
    for (const key of flowKeys) {
      if (row[key] !== undefined) result[key] = (result[key] ?? 0) + row[key]
    }
  }
  return result
}

export function validStatements(rows: Statement[]) {
  const seen = new Set<string>()
  for (const row of rows) {
    const key = row.year + '-' + row.month
    if (!row.details || seen.has(key)) return false
    seen.add(key)
    const totals = summarizeFlows(row.details)
    if (totals.income !== row.income || totals.expense !== row.expense || totals.tax !== row.tax) return false
  }
  return true
}

export function weeklyFlows(finance: Finance): CashFlow {
  const split = finance.pendingSplit
  const income = Math.round(finance.pendingIncome)
  const expense = Math.round(finance.pendingExpenses)
  const tax = Math.min(expense, Math.round(finance.pendingTax ?? 0))
  const priorIncome = Math.min(income, Math.round(split?.priorIncome ?? 0))
  const priorExpense = Math.min(expense - tax, Math.round(split?.priorExpense ?? 0))
  const sponsorship = Math.min(income - priorIncome, Math.round(split?.sponsorship ?? 0))
  const staff = Math.min(expense - tax - priorExpense, Math.round(split?.staff ?? 0))
  return { salary: income - sponsorship - priorIncome, sponsorship, priorIncome, priorExpense,
    staff, tax, living: expense - tax - staff - priorExpense }
}

export function entryCategory(type: FinanceLedgerEntry['type'], positive: boolean): FlowKey {
  if (type === 'purchase') return positive ? 'sale' : 'acquisition'
  if (type === 'investment') return positive ? 'investmentIn' : 'investmentOut'
  if (!positive) return 'otherExpense'
  if (type === 'transfer') return 'signing'
  if (type === 'bonus') return 'bonus'
  return type === 'sponsor' ? 'sponsorship' : 'otherIncome'
}