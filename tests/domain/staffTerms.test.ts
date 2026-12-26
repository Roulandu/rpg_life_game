import { expect, it } from 'vitest'
import { supportFor, sessionAvailable } from '../../src/domain/staffTerms'
import { readyWorld } from '../fixtures/matchday'
import { member } from '../fixtures/staff'

it('其他球员的保障只看实际工资档位，不借用玩家团队', () => {
  const w = readyWorld(42)
  const ai = Object.values(w.players).find(p => !p.isUser)!
  expect(supportFor(w.players[w.playerId]).risk).toBe(1)
  ai.contract.wageWeekly = 50000
  expect(supportFor(ai).days).toBe(1)
  ai.contract.wageWeekly = 150000
  expect(supportFor(ai).days).toBe(0.9)
  ai.contract.wageWeekly = 500000
  expect(supportFor(ai)).toMatchObject({ risk: 0.85, days: 0.8 })
})

it('每八周一档，未使用的服务不叠加', () => {
  const m = member('trainer', 90)
  expect(sessionAvailable(m)).toBe(false)
  m.serviceWeeks = 17
  expect(sessionAvailable(m)).toBe(true)
  m.lastSession = 2
  expect(sessionAvailable(m)).toBe(false)
})