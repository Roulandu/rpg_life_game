import { expect, it } from 'vitest'
import { advanceUntilDecision } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('回归: 伤停未登场的比赛也会停下展示结果', () => {
  const w = readyWorld()
  w.players[w.playerId].injury = { kind: '扭伤', daysLeft: 9, severity: 2 }
  w.day = 7
  const result = advanceUntilDecision(w, 10)
  expect(result.stopReason).toBe('matchday')
  expect(result.days).toHaveLength(1)
  expect(result.days[0].match).toMatchObject({ status: 'final', userPlayed: false })
})
