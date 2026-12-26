import { formatMoney } from '../../lib'

type Terms = { appearanceBonus?: number; releaseClause?: number; buyout?: boolean }

export function ContractTerms({ terms }: { terms: Terms }) {
  if (!terms.appearanceBonus && !terms.releaseClause) return null
  return (
    <p className="mb-2 text-xs leading-relaxed text-muted">
      {terms.buyout && <span className="block font-semibold text-accent">本次报价触发原合同解约金</span>}
      联赛出场奖 {formatMoney(terms.appearanceBonus ?? 0)} / 场 · 解约金 {formatMoney(terms.releaseClause ?? 0)}
    </p>
  )
}