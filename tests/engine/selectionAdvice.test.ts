import { expect, it } from 'vitest'
import { overall, selectLineup } from '../../src/domain'
import { selectionAdvice } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('回归: 同位置竞争只比较队内该位置，伤病优先于能力', () => {
  const w = readyWorld()
  const p = w.players[w.playerId]
  const a = selectionAdvice(w)
  expect(w.players[a.rivalId!].position).toBe(p.position)
  expect(a.role).toBe('首发热门')
  p.injury = { kind: '拉伤', daysLeft: 7, severity: 2 }
  expect(selectionAdvice(w).role).toBe('伤停')
})

it('回归: 同一位置有两名首发时，竞争门槛是第二席', () => {
  const w = readyWorld(21)
  const starters = selectLineup(w.clubs[w.clubId], w.players, { excludePlayerId: w.playerId })
  const same = starters.filter(p => p.position === 'CM').sort((a,b) => overall(a) - overall(b))
  expect(same.length).toBe(2)
  expect(selectionAdvice(w).rivalId).toBe(same[0].id)
})
