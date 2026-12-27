import { expect, it } from 'vitest'
import { buildMatchLineups, initialShirts } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('按球员而非首发顺序配号，换位、伤停和对手轮换不会产生重号', () => {
  const w = readyWorld()
  const home = w.clubs[w.clubId]
  const away = Object.values(w.clubs).find(c => c.id !== home.id)!
  const mine = initialShirts(home)
  expect(w.office!.shirts).toEqual(mine)
  expect(new Set(Object.values(mine.byId)).size).toBe(home.squadIds.length)
  const config = { homeId: home.id, awayId: away.id, userPlayed: true }
  const line = buildMatchLineups(w, config)
  for (const p of line.home) expect(p.number).toBe(mine.byId[p.id])
  w.players[line.home.find(p => !p.isUser)!.id].injury = { severity: 1, kind: '扭伤', daysLeft: 5 }
  const after = buildMatchLineups(w, config)
  for (const p of after.home) expect(p.number).toBe(mine.byId[p.id])
  expect(new Set(after.away.map(p => p.number)).size).toBe(11)
})
