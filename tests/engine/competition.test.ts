import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { playDay } from '../../src/engine'
import { promotionResult } from '../../src/engine/promotion'
import { expectedGoals } from '../../src/engine/matchGoals'
import { readyWorld } from '../fixtures/matchday'

it('升级半决赛两回合总分决胜，决赛在中立场，重复评估不重抽', () => {
  const w = readyWorld(42)
  const first = promotionResult(w)
  const games = w.international!.playoffs!
  for (const g of games.slice(0, 2)) {
    expect(g.legs).toHaveLength(2)
    const [out, back] = g.legs!
    expect([g.a, g.b]).toEqual([out[1] + back[0], out[0] + back[1]])
    expect(g.winner).toBeTruthy()
  }
  expect(games[2].neutral).toBe(true)
  expect(first?.promoted).toContain(games[2].winner)
  promotionResult(w)
  expect(w.international!.playoffs).toEqual(games)
  expect(importWorld(exportWorld(w)).international!.playoffs).toEqual(games)
})

it('国内杯和洲际杯决赛中立，平局淘汰赛有决胜依据', () => {
  const w = readyWorld(42)
  while (w.week < 38) playDay(w, { autoResolve: true })
  const final = Object.values(w.fixtures).find(f => f.competitionId.startsWith('cup:') && f.round === 6)!
  expect(final.neutral).toBe(true)
  expect(expectedGoals(70, 70, null)).toBeCloseTo(1.29)
  const games = w.international!.cup!.games.slice(48)
  expect(games.at(-1)?.neutral).toBe(true)
  for (const g of games.filter(g => g.a === g.b)) {
    expect(g.extra).toHaveLength(2)
    if (g.extra![0] === g.extra![1]) expect(g.penalties).toHaveLength(2)
  }
}, 15000)