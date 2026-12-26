import { expect, it } from 'vitest'
import { assertWorld } from '../../src/domain/schema/save.schema'
import { readyWorld } from '../fixtures/matchday'

it('母队不能冒用其他球队身份，租借账目不能为负数', () => {
  const w = readyWorld()
  const parent = Object.keys(w.clubs).find(id => id !== w.clubId)!
  w.office!.loan = { parent, until: w.season, parentPaid: 0, hostPaid: 0, days: 0 }
  expect(() => assertWorld(w)).toThrow(/母队/)
  w.players[w.playerId].contract.clubId = parent
  w.office!.loan.hostPaid = -1
  expect(() => assertWorld(w)).toThrow()
})