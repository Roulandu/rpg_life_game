import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { farewellHosts, farewellView, type WorldState } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { startFarewell } from '../../src/engine/farewell'
import { replenishSquads } from '../../src/engine/academy'
import { readyWorld, playToKeyMoments } from '../fixtures/matchday'

function official(w: WorldState) {
  const { office, ...rest } = w
  const { farewells: _farewells, ...other } = office!
  return structuredClone({ ...rest, other })
}

it('队友真实退役发出邀请，跨季过期，参赛后只有独立战报变化', () => {
  const w = readyWorld(42)
  const relation = Object.values(w.relationships).find(r => r.role === 'teammate')!
  const host = relation.id.slice('rel:teammate:'.length)
  w.players[host].age = 40
  replenishSquads(w)
  w.season++
  expect(farewellHosts(w).some(g => g.id === host)).toBe(true)
  const late = structuredClone(w)
  late.season += 3
  expect(farewellHosts(late)).toEqual([])
  const before = official(w)
  expect(startFarewell(w, host, [host])).toBeNull()
  expect(careerAction(w, { type: 'farewell', host, guests: [] })).toBeTruthy()
  expect(startFarewell(w, host, [])).toBeNull()
  const play = { type: 'exhibition', host, step: 0, id: 'pass' } as const
  expect(careerAction(w, { ...play, id: 'duel' })).toBeNull()
  expect(careerAction(w, play)).toBeTruthy()
  expect(careerAction(w, play)).toBeNull()
  const copy = importWorld(exportWorld(w))
  for (const game of [w, copy]) {
    expect(careerAction(game, { ...play, step: 1, id: 'shoot' })).toBeTruthy()
    expect(careerAction(game, { ...play, step: 2 })).toBeTruthy()
    expect(careerAction(game, { ...play, step: 3 })).toBeNull()
    expect(startFarewell(game, host, [])).toBeNull()
  }
  const result = farewellView(w, w.office!.farewells![0])
  expect(result.timeline).toHaveLength(3)
  expect(result.options).toEqual([])
  expect(farewellView(copy, copy.office!.farewells![0])).toEqual(result)
  expect(official(w)).toEqual(before)
})

it('个人告别须退役，拒绝陌生人、重复名单和正式直播中的开球', () => {
  const w = readyWorld()
  const id = w.office!.rival!.id
  expect(startFarewell(w, w.playerId, [])).toBeNull()
  w.retired = true
  expect(startFarewell(w, w.playerId, ['unknown'])).toBeNull()
  expect(startFarewell(w, w.playerId, [id, id])).toBeNull()
  expect(startFarewell(w, w.playerId, [id])).toBeTruthy()
  expect(careerAction(w, { type: 'exhibition', host: w.playerId, step: 0, id: 'duel' })).toBeTruthy()
  const live = playToKeyMoments().world
  live.retired = true
  expect(startFarewell(live, live.playerId, [])).toBeNull()
})
