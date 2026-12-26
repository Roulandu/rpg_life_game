import { expect, it } from 'vitest'
import { generateWorld } from '../../src/world'
import { playDay } from '../../src/engine'
import { computeLeagueTable, fixtureDayOf, type WorldState } from '../../src/domain'
import { exportWorld, importWorld } from '../../src/db'
import { testOptions, TEST_NOW } from '../fixtures/career'

function hasClubGame(w: WorldState, week: number) {
  return Object.values(w.fixtures).some(f => f.week === week && fixtureDayOf(f) === 3
    && [f.homeId, f.awayId].includes(w.clubId))
}

it('洲际杯 16 队 48 场小组赛和 7 场淘汰赛，跨国客场与本国赛程错开', () => {
  const w = generateWorld(testOptions({ clubId: 'club:ESP:1:01' }), TEST_NOW)
  while (w.week < 38) playDay(w, { autoResolve: true })
  const cup = w.international?.cup
  expect(cup?.teams.length).toBe(16)
  expect(cup?.games).toHaveLength(55)
  expect(cup?.champion).toBeTruthy()
  const mine = cup!.games.filter(g => [g.home, g.away].includes(w.clubId))
  expect(mine.length).toBeGreaterThanOrEqual(6)
  expect(new Set(mine.map(m => m.week)).size).toBe(mine.length)
  for (const game of mine) {
    expect(hasClubGame(w, game.week)).toBe(false)
  }
  expect(importWorld(exportWorld(w)).international).toEqual(w.international)
  verifyPromotion(w)
}, 15000)

function verifyPromotion(w: WorldState) {
  while (w.day !== 7) playDay(w, { autoResolve: true })
  const qualified = computeLeagueTable(w, 'league:ESP:1').slice(0, 4).map(r => r.clubId)
  const lower = computeLeagueTable(w, 'league:ESP:2').map(r => r.clubId)
  playDay(w, { autoResolve: true })
  expect(w.international?.qualified).toEqual(qualified)
  const promoted = w.leagues['league:ESP:1'].clubIds.filter(id => lower.includes(id))
  expect(promoted).toHaveLength(3)
  expect(promoted).toEqual(expect.arrayContaining(lower.slice(0, 2)))
  expect(w.international?.playoffs).toHaveLength(3)
  expect(promoted).toContain(w.international?.playoffs?.at(-1)?.winner)
  playDay(w, { autoResolve: true })
  expect(w.international?.cup?.teams.map(t => t.id)).toEqual(expect.arrayContaining(qualified))
}
