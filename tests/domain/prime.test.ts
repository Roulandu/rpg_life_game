import { expect, it } from 'vitest'
import { primePaths } from '../../src/domain/prime'
import { generateWorld } from '../../src/world'
import { TEST_NOW, testOptions } from '../fixtures/career'

it('青年球员不提前展示晚年路线，青年队不冒充成年队', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  expect(primePaths(w)).toEqual([])
  w.players[w.playerId].age = 32
  expect(primePaths(w)).toHaveLength(4)
  expect(primePaths(w).every(r => !r.done)).toBe(true)
})

it('成年队目标按赛季和实际出场分钟计，不累计青年队与前季', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  w.players[w.playerId].age = 32
  const matches = (w.international ??= { start: w.season, matches: [], recent: [], pyramid: {} }).matches
  const cap = { opponent: '英格兰', week: 6, season: w.season, tier: '成年队', scored: 1, conceded: 0,
    goals: 0, assists: 0, minutes: 90 } as const
  const done = () => primePaths(w).find(r => r.id === 'country')?.done
  matches.push({ ...cap, tier: 'U21' }, { ...cap, season: w.season - 1 }, cap, { ...cap, week: 12 })
  expect(done()).toBe(false)
  matches.push({ ...cap, week: 26 })
  expect(done()).toBe(true)
})
