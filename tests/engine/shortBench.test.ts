import { expect, it } from 'vitest'
import { selectLineup } from '../../src/domain'
import { rotations } from '../../src/engine/rotations'
import { createRng } from '../../src/lib'
import { readyWorld } from '../fixtures/matchday'

it('替补席只有前锋时仍能换下后卫，不会重复派上同一人', () => {
  const w = readyWorld()
  const club = w.clubs[w.clubId]
  const squad = club.squadIds.map(id => w.players[id]).filter(p => !p.isUser)
  const forward = squad.find(p => p.position === 'ST')!
  const defenders = selectLineup(club, w.players).filter(p => p.position === 'CB' || p.position === 'LB')
  expect(defenders.length).toBeGreaterThan(0)
  club.squadIds = [...defenders, forward].map(p => p.id)
  const result = rotations(w, club, defenders, createRng(21, 'short-bench'))
  expect(result.filter(s => s.player.id === forward.id)).toHaveLength(1)
  expect(result.reduce((n, s) => n + s.to - s.from, 0)).toBe(90 * defenders.length)
})
