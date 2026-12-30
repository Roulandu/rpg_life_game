import { expect, it } from 'vitest'
import { readyWorld } from '../fixtures/matchday'

import * as domain from '../../src/domain'

function absentExport(name: string) {
  expect(domain).not.toHaveProperty(name)
}

it('公共入口不再开放理财操作 INVESTMENT_KINDS', () => absentExport('INVESTMENT_KINDS'))
it('公共入口不再开放理财操作 INVESTMENT_KIND_ORDER', () => absentExport('INVESTMENT_KIND_ORDER'))
it('公共入口不再开放理财操作 holdingsValue', () => absentExport('holdingsValue'))
it('公共入口不再开放理财操作 unrealizedGain', () => absentExport('unrealizedGain'))
it('公共入口不再开放理财操作 investmentDaysLeft', () => absentExport('investmentDaysLeft'))
it('公共入口不再开放理财操作 exitFeeOf', () => absentExport('exitFeeOf'))
it('公共入口不再开放理财操作 termDaysOf', () => absentExport('termDaysOf'))

it('成长投资独立于现金理财', () => {
  const w = readyWorld()
  expect(w.players[w.playerId].attrInvestment).toBeDefined()
  expect(w.finance).not.toHaveProperty('investments')
})
