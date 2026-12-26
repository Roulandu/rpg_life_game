import { flowKeys, flowLabels, sumFlows, summarizeFlows } from '../../domain'
import type { CashFlow, WorldState } from '../../domain'
import { Card, SectionTitle } from './Card'

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const money = (pence: number) => gbp.format(pence / 100)

function Breakdown({ parts }: { parts: CashFlow }) {
  const { income, expense } = summarizeFlows(parts)
  return <div className="space-y-1 pb-2 tabular-nums">
    <p className="font-semibold">收入 {money(income)} · 支出 {money(expense)}</p>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
      {flowKeys.filter(key => parts[key]).map(key =>
        <span key={key}>{flowLabels[key]} {money(parts[key]!)}</span>)}
    </div>
  </div>
}

export function Statements({ world }: { world: WorldState }) {
  const rows = world.finance.statements ?? []
  const seasons = [...new Set(rows.map(row => row.season))]
  return (
    <section className="mb-3">
      <SectionTitle>月度与赛季报表</SectionTitle>
      <Card className="space-y-2 text-xs leading-relaxed">
        <p className="text-muted">按结算日统计，含资产买卖。周薪的 12% 为游戏税费，已计入支出。升级前无法拆分的款项单列。</p>
        {!rows.length && <p>第一笔账目结算后会出现在这里。</p>}
        {seasons.map(season => {
          const months = rows.filter(row => row.season === season)
          const details = months.map(r => r.details ?? { priorIncome: r.income, priorExpense: r.expense - r.tax, tax: r.tax })
          const parts = sumFlows(details)
          const { income, expense } = summarizeFlows(parts)
          return <details key={season} open={season === seasons[0]}>
            <summary className="min-h-11 cursor-pointer py-3 font-semibold">{season} 赛季净额 · {money(income - expense)}</summary>
            <Breakdown parts={parts} />
            {months.map((row, index) => (
              <details key={row.year + '-' + row.month} className="border-t border-line">
                <summary className="min-h-11 cursor-pointer py-3">{row.year} 年 {row.month} 月 · 净额 {money(row.income - row.expense)}</summary>
                <Breakdown parts={details[index]} />
              </details>
            ))}
          </details>
        })}
      </Card>
    </section>
  )
}