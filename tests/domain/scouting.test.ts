import { expect, it } from 'vitest'
import { scoutReport } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('至少两场且差三次才针对，交换打法反转方向，对手风格影响幅度', () => {
  const w = readyWorld()
  const club = w.clubs[w.clubId]
  club.style = 'highPress'
  w.office!.scouting = [{ match: 'a', shots: 4, passes: 0 }]
  const read = () => scoutReport(w, club)
  expect(read().shift).toBe(0)
  w.office!.scouting.push({ match: 'b', shots: 0, passes: 2 })
  expect(read().shift).toBe(0)
  w.office!.scouting[0].shots++
  expect(read()).toMatchObject({ games: 2, shots: 5, passes: 2, shift: -10 })
  club.style = 'direct'
  expect(read().shift).toBe(-6)
  w.office!.scouting[0].shots = 0
  w.office!.scouting[1].passes = 5
  expect(read().shift).toBe(6)
})
