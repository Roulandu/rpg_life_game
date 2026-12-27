import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerAction, signAbroad, foreignOffers } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { officeSunday } from '../../src/engine/office'
import { reviewFame } from '../../src/engine/fameReview'
import type { FameChoice, WorldState } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

function act(w: WorldState, id: FameChoice) {
  return careerAction(w, { type: 'fame', id })
}

it('相同开局下采访、拍摄和路线产生不同代价，商业活动只结算一次', () => {
  const w = readyWorld(42)
  const p = w.players[w.playerId]
  const d = w.office!.fame!
  careerAction(w, { type: 'interview', id: 'bold' })
  expect(d.exposure).toBeGreaterThan(0)
  const before = d.exposure
  careerAction(w, { type: 'sponsor' })
  careerAction(w, { type: 'shoot' })
  expect(d.exposure).toBeGreaterThan(before)
  const other = structuredClone(w)
  expect(act(other, 'quiet')).toBeTruthy()
  expect(act(w, 'star')).toBeTruthy()
  expect(act(w, 'quiet')).toBeNull()
  const balance = w.finance.balance
  const fitness = p.fitness
  const fee = d.duty!.fee
  expect(act(w, 'attend')).toBeTruthy()
  expect(act(w, 'attend')).toBeNull()
  expect(w.finance.balance).toBe(balance + fee)
  expect(p.fitness).toBe(fitness - 8)
  expect(d.done).toBe(1)
  for (const game of [w, other]) reviewFame(game)
  expect(d.exposure).toBeGreaterThan(other.office!.fame!.exposure)
  expect(d.privacy).toBeLessThan(other.office!.fame!.privacy)
  expect(w.office!.publicity!.interest).toBeGreaterThan(other.office!.publicity!.interest)
})

it('跨季到期不能通过换队规避，缺席、隐私危机和保护均防重复', () => {
  const w = readyWorld(42)
  w.week = 38
  act(w, 'star')
  const d = w.office!.fame!
  d.privacy = 10
  const player = w.players[w.playerId]
  player.fitness = 5
  expect(act(w, 'attend')).toBeNull()
  const morale = player.morale
  reviewFame(w)
  expect(player.morale).toBeLessThan(morale)
  w.season++
  w.week = 1
  expect(act(w, 'quiet')).toBeNull()
  officeSunday(w)
  expect(d.missed).toBe(1)
  const saved = structuredClone(d)
  reviewFame(w)
  expect(d).toEqual(saved)
  const privacy = d.privacy
  expect(act(w, 'shield')).toBeTruthy()
  expect(d.privacy).toBeGreaterThan(privacy)
  expect(act(w, 'shield')).toBeNull()
})

it('曝光带来亲友请求，跨国保留，帮助、婉拒和逾期有不同结果', () => {
  const w = readyWorld(42)
  act(w, 'star')
  const offer = foreignOffers(w)[0]
  const duty = structuredClone(w.office!.fame!.duty)
  signAbroad(w, offer.id, createLeaguesAndClubs(w.seed, offer.clubId))
  expect(w.office!.fame!.duty).toEqual(duty)
  act(w, 'attend')
  w.office!.fame!.exposure = 70
  reviewFame(w)
  expect(w.office!.fame!.request).toBeDefined()
  const refuse = importWorld(exportWorld(w))
  const late = structuredClone(w)
  w.finance.balance = 24999
  expect(act(w, 'help')).toBeNull()
  w.finance.balance = 25000
  expect(act(w, 'help')).toBeTruthy()
  expect(w.finance.balance).toBe(0)
  expect(act(w, 'help')).toBeNull()
  const balance = refuse.finance.balance
  expect(act(refuse, 'decline')).toBeTruthy()
  expect(refuse.finance.balance).toBe(balance)
  late.week += 2
  reviewFame(late)
  const trust = (g: WorldState) => Object.values(g.relationships).find(r => r.role === 'family')!.trust
  expect(trust(w)).toBeGreaterThan(trust(refuse))
  expect(trust(refuse)).toBeGreaterThan(trust(late))
})
