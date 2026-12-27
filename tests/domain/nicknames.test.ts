import { expect, it } from 'vitest'
import { nicknameFor } from '../../src/domain'

const base = { fixture: 'a', season: 2026, week: 1, teamId: 'team', otherId: 'other',
  team: '蓝队', opponent: '白队', scored: 3, conceded: 2, minutes: 90, started: true,
  line: 'MID' as const, rating: 8, goals: [86], assists: [] }

it('终场只按优先级取一个外号，绝杀必须守住一球胜差', () => {
  expect(nicknameFor(base)).toBeUndefined()
  expect(nicknameFor({ ...base, winner: 86 })).toBe('late')
  expect(nicknameFor({ ...base, winner: 86, goals: [5, 25, 86] })).toBe('hat')
  expect(nicknameFor({ ...base, goals: [13, 86] })).toBe('brace')
  expect(nicknameFor({ ...base, assists: [5, 20] })).toBe('provider')
  expect(nicknameFor({ ...base, assists: [5] })).toBe('allround')
  expect(nicknameFor({ ...base, started: false, minutes: 22 })).toBe('sub')
})

it('零封需要出场至少 75 分钟且评分达到 7，区分门将和后卫', () => {
  const clean = { ...base, goals: [], conceded: 0, line: 'GK' as const }
  expect(nicknameFor(clean)).toBe('keeper')
  expect(nicknameFor({ ...clean, line: 'DEF' })).toBe('wall')
  expect(nicknameFor({ ...clean, rating: 6.9 })).toBeUndefined()
  expect(nicknameFor({ ...clean, minutes: 74 })).toBeUndefined()
})
