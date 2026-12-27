import { expect, it } from 'vitest'
import { coachProfile, coachPreference } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('同一身份稳定对应六类哲学之一，各自的用人偏好有实际差异', () => {
  const w = readyWorld(42)
  const list = Object.values(w.clubs).map(c => coachProfile(w.seed, c.coach.id))
  expect(new Set(list.map(c => c.title)).size).toBe(6)
  const p = w.players[w.playerId]
  for (const club of Object.values(w.clubs)) {
    const info = coachProfile(w.seed, club.coach.id)
    expect(coachProfile(w.seed, club.coach.id)).toEqual(info)
    const saved = p.attributes[info.attr]
    p.attributes[info.attr] = 15
    const low = coachPreference(p, info)
    p.attributes[info.attr] = 95
    expect(coachPreference(p, info)).toBeGreaterThan(low)
    p.attributes[info.attr] = saved
  }
})
