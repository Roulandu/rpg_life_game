import { Link } from 'react-router-dom'
import { useGameStore } from '../../store'
import { formatMoney } from '../../lib'
import { Card, SectionTitle } from '../components/Card'
import { PageHeader } from '../components/PageHeader'

export function FinanceScreen() {
  const w = useGameStore(s => s.world)
  if (!w) return null
  const f = w.finance
  const sponsors = f.sponsorships.filter(s => s.endSeason >= w.season).reduce((v, s) => v + s.weekly, 0)
  const cost = w.staff.reduce((sum, m) => sum + m.weeklyCost, 0)
  return <main className="page-pad sm:mx-auto sm:max-w-[760px] space-y-4 pb-8">
    <PageHeader title="足球收入" eyebrow="我的 · 合同与训练" />
    <Card className="space-y-2 p-4 text-sm">
      <p>可用余额</p>
      <strong className="block text-3xl tabular-nums text-teal">{formatMoney(f.balance)}</strong>
      {!!f.debt && <p className="text-warn">待偿还 {formatMoney(f.debt)}</p>}
      <p>合同周薪 {formatMoney(w.players[w.playerId].contract.wageWeekly)}</p>
      <p>每周代言 {formatMoney(sponsors)} · 团队薪酬 {formatMoney(cost)}</p>
      <p className="text-muted">本周待结算 {formatMoney(Math.round(f.pendingIncome) - Math.round(f.pendingExpenses))}</p>
    </Card>
    <div className="flex flex-wrap gap-3">
      <Link className="btn-secondary" to="/office?focus=business">查看代言</Link>
      <Link className="btn-secondary" to="/staff">个人团队</Link>
      <Link className="btn-secondary" to="/game?plan=1">安排特训</Link>
    </div>
    <section><SectionTitle>最近收支</SectionTitle>
      {f.ledger.slice(0, 10).map((row, index) => <p key={index} className="flex justify-between gap-3 border-b border-line py-3 text-sm">
        <span>{row.season} · 第 {row.week} 周　{row.label}</span><span className="tabular-nums">{formatMoney(row.amount)}</span>
      </p>)}
    </section>
  </main>
}
