import { personalAssetTerms, type WorldState } from '../../../domain'
import { formatMoney } from '../../../lib'
import { useGameStore } from '../../../store'
import { Card, SectionTitle } from '../../components/Card'

function repayment(value: number, debt: number) {
  const paid = Math.min(value, debt)
  return '偿还 ' + formatMoney(paid) + ' · 到账 ' + formatMoney(value - paid)
}

function AssetGroup({ world, kind }: { world: WorldState; kind: 'apartment' | 'car' }) {
  const act = useGameStore(s => s.actOnCareer)
  const terms = personalAssetTerms(kind)!
  const items = world.finance.personalAssets?.filter(item => item.kind === kind) ?? []
  const debt = world.finance.debt ?? 0
  const disabled = world.retired || Boolean(world.pendingDayPlan)
  return (
    <div className="space-y-2 py-2">
      <h3 className="text-sm font-semibold">{terms.name}</h3>
      <p className="text-muted">
        每周养护 {formatMoney(terms.upkeep)} · {terms.change > 0 ? '增值' : '折旧'} {Math.abs(terms.change * 100)}%
      </p>
      {!items.length && <button type="button" className="btn-secondary min-h-11 px-3"
        disabled={disabled || debt > 0 || world.finance.balance < terms.cost}
        onClick={() => void act({ type: 'buyAsset', id: kind })}>
        购入{terms.name} · {formatMoney(terms.cost)}
      </button>}
      {items.map(item => (
        <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
          <span>现值 {formatMoney(item.value)}</span>
          <button type="button" className="btn-secondary min-h-11 px-3" disabled={disabled}
            onClick={() => void act({ type: 'sellAsset', id: item.id })}>出售{terms.name}</button>
          {debt > 0 && <p className="w-full text-warn">{repayment(item.value, debt)}</p>}
        </div>
      ))}
    </div>
  )
}

export function PersonalAssets({ world }: { world: WorldState }) {
  const car = world.office?.carValue ?? 0
  const act = useGameStore(s => s.actOnCareer)
  return (
    <section className="mb-3">
      <SectionTitle>生活资产</SectionTitle>
      <Card className="divide-y divide-line text-xs leading-relaxed">
        <p className="pb-2 text-muted">周日扣除养护费并更新现值。出售后先还欠款，剩余款项转入现金。自住小公寓不收租。</p>
        <AssetGroup world={world} kind="apartment" />
        <AssetGroup world={world} kind="car" />
        {car > 0 && <div className="pt-2">
          <button type="button" className="btn-secondary min-h-11 px-3" disabled={world.retired || Boolean(world.pendingDayPlan)}
            onClick={() => void act({ type: 'sellCar' })}>出售代步车 · {formatMoney(car)}</button>
          {!!world.finance.debt && <p className="mt-2 text-warn">{repayment(car, world.finance.debt)}</p>}
        </div>}
      </Card>
    </section>
  )
}