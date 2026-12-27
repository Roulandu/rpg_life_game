import { expect, it } from 'vitest'
import { compareNominees, goldenScore, type Nominee } from '../../src/domain'

const data: Nominee = { id: 'a', name: '小明', position: 'GK', club: 'c', team: '联队', country: 'ENG',
  tier: 1, apps: 33, goals: 0, assists: 0, rating: 7, conceded: 18, honors: [], background: false, score: 0 }

it('位置、丢球、出场和赛事奖杯参与评分，同分按稳定身份排序', () => {
  const base = goldenScore(data)
  expect(goldenScore({ ...data, position: 'ST' })).toBeLessThan(base)
  expect(goldenScore({ ...data, conceded: 72 })).toBeLessThan(base)
  expect(goldenScore({ ...data, tier: 2 })).toBeLessThan(base)
  expect(goldenScore({ ...data, apps: 15 })).toBeLessThan(base)
  expect(goldenScore({ ...data, honors: ['洲际杯冠军'] })).toBeGreaterThan(base)
  expect(compareNominees(data, { ...data, id: 'b' })).toBeLessThan(0)
  expect(compareNominees(data, data)).toBe(0)
})
