import { expect, it } from 'vitest'
import { captainOrder, leadership } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('正副队长不重复，教练、队友与出场次数共同决定申请资格', () => {
  const w = readyWorld()
  const order = captainOrder(w)
  expect(new Set(order).size).toBe(w.clubs[w.clubId].squadIds.length)
  expect(order.slice(0, 2)).not.toContain(w.playerId)
  expect(leadership(w).eligible).toBeUndefined()
  w.office!.captaincy!.apps = 12
  for (const p of Object.values(w.relationships)) p.trust = 80
  expect(leadership(w).eligible).toBe('captain')
  for (const p of Object.values(w.relationships)) if (p.role === 'coach') p.trust = 61
  expect(leadership(w).eligible).toBe('vice')
  for (const p of Object.values(w.relationships)) if (p.role === 'teammate') p.trust = 20
  expect(leadership(w).eligible).toBeUndefined()
})
