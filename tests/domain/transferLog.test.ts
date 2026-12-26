import { expect, it } from 'vitest'
import { assertWorld } from '../../src/domain/schema/save.schema'
import { readyWorld } from '../fixtures/matchday'

it('现行存档必须提供有效转会记录，拒绝虚假负金额', () => {
  const w = readyWorld()
  delete w.office!.transfers
  expect(() => assertWorld(w)).toThrow()
  const entry = { thread: 'a', season: w.season, week: 1, day: 1, kind: '签约' as const,
    fromId: 'a', toId: 'b', from: '甲', to: '乙', fee: 0, wage: 100, bonus: 300, commission: 15 }
  w.office!.transfers = [entry]
  expect(() => assertWorld(w)).not.toThrow()
  entry.fee = -1
  expect(() => assertWorld(w)).toThrow()
})