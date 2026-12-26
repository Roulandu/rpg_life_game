import { expect, it } from 'vitest'
import { assertWorld } from '../../src/domain/schema/save.schema'
import { readyWorld } from '../fixtures/matchday'

it('出场承诺只允许当前球队、合法场次和实际分钟上限', () => {
  const w = readyWorld()
  const office = w.office!
  office.promise = '主力竞争'
  office.playingTime = { clubId: w.clubId, games: 2, minutes: 181 }
  expect(() => assertWorld(w)).toThrow()
  office.playingTime.minutes = 180
  expect(() => assertWorld(w)).not.toThrow()
  office.playingTime.clubId = 'unknown'
  expect(() => assertWorld(w)).toThrow()
})