import { ActionLinks } from '../components/ActionLinks'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Wallet } from 'lucide-react'
import { holdingsValue, unrealizedGain } from '../../domain'
import type { FinanceLedgerEntry } from '../../domain'
import { formatDayLabel, formatMoney, formatMoneyShort } from '../../lib'
import { useGameStore } from '../../store'
import { Card, EmptyState, SectionTitle } from '../components/Card'
import { PersonalAssets } from './finance/PersonalAssets'
import { Statements } from '../components/Statements'
import { PageHeader } from '../components/PageHeader'
import { LEDGER_TYPE_LABEL } from '../labels'
import { FamilyCard } from './finance/FamilyCard'
import { FinanceOverview } from './finance/FinanceOverview'
import { HoldingsList } from './finance/HoldingsList'
import { InvestSheet } from './finance/InvestSheet'

const LEDGER_KEEP = 12

type LedgerTypeFilter = 'all' | FinanceLedgerEntry['type']

function ledgerRow(entry: FinanceLedgerEntry, index: number) {
  return (
    <li key={`${entry.season}:${entry.week}:${index}`} className="flex items-center justify-between gap-3 py-1.5">
      <span className="min-w-0 truncate text-[12px] text-muted">第 {entry.week} 周 · {entry.label}</span>
      <span className={`shrink-0 font-mono text-[12px] ${entry.amount < 0 ? 'text-warn' : 'text-accent'}`}>
        {formatMoney(entry.amount)}
      </span>
    </li>
  )
}

/** 账本区：先按流水类型筛选，再截断到最近 LEDGER_KEEP 条；档位只列存档里真实出现过的类型。 */
function LedgerPanel({ ledger }: { ledger: FinanceLedgerEntry[] }) {
  const [ledgerType, setLedgerType] = useState<LedgerTypeFilter>('all')

  const presentTypes: FinanceLedgerEntry['type'][] = []
  for (const entry of ledger) {
    if (!presentTypes.includes(entry.type)) presentTypes.push(entry.type)
  }
  const visible = ledgerType === 'all' ? ledger : ledger.filter((entry) => entry.type === ledgerType)

  return (
    <>
      {ledger.length > 0 && (
        <div role="group" aria-label="流水类型筛选" className="mb-2 flex flex-wrap gap-1.5">
          {(['all', ...presentTypes] as LedgerTypeFilter[]).map((option) => {
            const active = ledgerType === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setLedgerType(option)}
                className={`chip min-h-11 ${active ? 'btn-primary' : ''}`}
              >
                {option === 'all' ? '全部' : LEDGER_TYPE_LABEL[option]}
              </button>
            )
          })}
        </div>
      )}
      <Card>
        {visible.length === 0 ? (
          <p className="text-[12px] text-muted">这个存档还没有账目。</p>
        ) : (
          <ul className="divide-y divide-line">{visible.slice(0, LEDGER_KEEP).map(ledgerRow)}</ul>
        )}
      </Card>
    </>
  )
}

export function FinanceScreen() {
  const world = useGameStore((state) => state.world)
  const redeemInvestment = useGameStore((state) => state.redeemInvestment)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [query] = useSearchParams()

  if (!world) return null

  if (query.get('family') === '1') return <div className="page-pad mx-auto max-w-[760px]">
    <PageHeader eyebrow={formatDayLabel(world.season, world.week, world.day)} title="家庭生活"
      subtitle="聊聊近况，决定在哪里安家，与家人一起规划未来。" />
    <FamilyCard world={world} expanded />
  </div>
  const finance = world.finance
  const holdings = finance.investments
  const total = holdingsValue(holdings)
  const gain = unrealizedGain(holdings)
  const owned = (finance.personalAssets ?? []).reduce((sum, item) => sum + item.value, 0)

  return (
    <div className="page-pad pb-6 sm:mx-auto sm:max-w-[760px]">
      <PageHeader
        eyebrow={formatDayLabel(world.season, world.week, world.day)}
        title="资金运用"
        subtitle="投出去的钱离开余额，涨跌只算浮盈，赎回才回到可用余额。"
        right={<span className="chip font-mono">{formatMoney(finance.balance)}</span>}
      />

      <ActionLinks items={{ 家庭生活: '/finance?family=1', 个人团队: '/staff', 代言与资产: '/office?focus=business' }} />
      {Boolean(finance.debt) && (
        <Card className="mb-3 text-sm text-warn">欠款 {formatMoney(finance.debt ?? 0)} · 收入优先还款</Card>
      )}
      <FamilyCard world={world} />
      <FinanceOverview pendingIncome={finance.pendingIncome} pendingExpenses={finance.pendingExpenses} />

      <button type="button" className="btn-primary mb-3 w-full" onClick={() => setSheetOpen(true)}>
        <Wallet size={16} />
        把钱投出去
      </button>

      <section aria-label="持仓" className="mb-3 min-w-0">
        <SectionTitle>投出去的钱</SectionTitle>
        <Card>
          {holdings.length === 0 ? (
            <EmptyState title="还没有投出去的钱" body="工资与赞助按天累计、周日入账；开仓后这笔钱就离开余额，涨跌只挂在现值上。" />
          ) : (
            <HoldingsList
              investments={holdings}
              total={total}
              gain={gain}
              clock={world}
              onRedeem={(investmentId) => void redeemInvestment(investmentId)}
            />
          )}
        </Card>
      </section>

      <PersonalAssets world={world} />
      <Statements world={world} />

      <section aria-label="最近账目" className="mb-3 min-w-0">
        <SectionTitle right={<span className="chip">{finance.debt ? '净资产' : '总资产'} {formatMoneyShort(finance.balance + total + owned + (world.office?.carValue ?? 0) - (finance.debt ?? 0))}</span>}>账本</SectionTitle>
        <LedgerPanel ledger={finance.ledger} />
      </section>

      <InvestSheet open={sheetOpen} world={world} onClose={() => setSheetOpen(false)} />
    </div>
  )
}
