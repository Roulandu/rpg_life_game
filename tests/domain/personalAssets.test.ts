import { expect, it } from 'vitest'
import { personalAssetTerms } from '../../src/domain/personalAssets'
import { eventTemplateById } from '../../src/domain'

it('事件与资金页的两件资产定价一致，未知商品不能购买', () => {
  for (const kind of ['car', 'apartment']) {
    const choice = eventTemplateById('lifestyle_purchase')!.choices.find(c => c.id === kind)!
    const money = choice.effects.find(e => e.op === 'money')!
    expect(personalAssetTerms(kind)?.cost).toBe(-money.delta * 100)
  }
  expect(personalAssetTerms('constructor')).toBeNull()
})