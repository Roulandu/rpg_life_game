import { expect, it } from 'vitest'
import { assertWorld } from '../../src/domain/schema/save.schema'
import { readyWorld } from '../fixtures/matchday'

it('合同金额使用整数便士，兼容缺省与零值，拒绝小数和超出安全范围的金额', () => {
  const w = readyWorld()
  const contract = w.players[w.playerId].contract
  contract.releaseClause = 0
  expect(() => assertWorld(w)).not.toThrow()
  contract.appearanceBonus = 0.5
  expect(() => assertWorld(w)).toThrow()
  contract.appearanceBonus = Number.MAX_SAFE_INTEGER + 1
  expect(() => assertWorld(w)).toThrow()
})