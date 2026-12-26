import type { WorldState } from '../../domain'
import { formatMoney } from '../../lib'
import { Card, SectionTitle } from './Card'

export function Statements({ world }: { world: WorldState }) {
  const rows = world.finance.statements ?? []
  const seasons = [...new Set(rows.map(row => row.season))]
  return (
    <section className="mb-3">
      <SectionTitle>月度与赛季报表</SectionTitle>
      <Card className="space-y-2 text-xs leading-relaxed">
        <p className="text-muted">按到账日期统计收支，含资产买卖。周薪的 12% 为游戏税费，已计入支出。旧档从升级后开始记录。</p>
        {!rows.length && <p>第一笔账目结算后会出现在这里。</p>}
        {seasons.map(season => {
          const months = rows.filter(row => row.season === season)
          const net = months.reduce((n, r) => n + r.income - r.expense, 0)
          return <details key={season} open={season === seasons[0]}>
            <summary className="min-h-11 cursor-pointer py-3 font-semibold">{season} 赛季净额 · {formatMoney(net)}</summary>
            {months.map(row => (
              <div key={row.month} className="border-t border-line py-2">
                <p>{row.year} 年 {row.month} 月 · 净额 {formatMoney(row.income - row.expense)}</p>
                <p className="text-muted">收入 {formatMoney(row.income)} · 支出 {formatMoney(row.expense)} · 其中税费 {formatMoney(row.tax)}</p>
              </div>
            ))}
          </details>
        })}
      </Card>
    </section>
  )
}
