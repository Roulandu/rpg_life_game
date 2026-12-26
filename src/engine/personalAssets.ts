import { personalAssetTerms, type GameEvent, type WorldState } from '../domain'
import { settleCash } from './cash'
import { pushFinanceLedger } from './financeDaily'
import { matchInProgress } from './dayContext'

function purchase(w: WorldState, id: string, event: boolean) {
  const terms = personalAssetTerms(id)
  if (!terms || !w.office || w.finance.balance < terms.cost || w.finance.debt) return null
  const items = w.finance.personalAssets ??= []
  if (!event && items.some(item => item.kind === id)) return null
  const key = 'asset:' + w.season + ':' + w.office.sequence++
  const label = '购入' + terms.name
  items.push({ id: key, kind: terms.kind, value: terms.cost })
  if (!event) {
    settleCash(w.finance, -terms.cost)
    pushFinanceLedger(w, 'purchase', -terms.cost, label)
  }
  return label
}

/** 生活事件沿用模板的现金效果，登记时不能再扣一次。 */
export function acquireFromEvent(w: WorldState, choice: GameEvent['choices'][number]) {
  if (choice.id === 'save') return true
  const terms = personalAssetTerms(choice.id)
  const money = choice.effects.filter(e => e.op === 'money')
  if (!terms || money.length !== 1 || money[0].delta * -100 !== terms.cost || matchInProgress(w)) return false
  return Boolean(purchase(w, choice.id, true))
}

export function manageAsset(w: WorldState, action: { type: 'buyAsset' | 'sellAsset'; id: string }) {
  if (action.type === 'buyAsset') return purchase(w, action.id, false)
  const items = w.finance.personalAssets ?? []
  const index = items.findIndex(item => item.id === action.id)
  if (index < 0) return null
  const [item] = items.splice(index, 1)
  const label = '出售' + personalAssetTerms(item.kind)!.name
  settleCash(w.finance, item.value)
  pushFinanceLedger(w, 'purchase', item.value, label)
  return label
}

export function maintainAssets(w: WorldState) {
  for (const item of w.finance.personalAssets ?? []) {
    const terms = personalAssetTerms(item.kind)!
    settleCash(w.finance, -terms.upkeep)
    pushFinanceLedger(w, 'expense', -terms.upkeep, terms.name + '养护', 'maintenance')
    item.value = Math.max(1, Math.round(item.value * (1 + terms.change)))
  }
}