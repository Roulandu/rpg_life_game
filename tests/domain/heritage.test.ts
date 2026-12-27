import { expect, it } from 'vitest'
import { validHeritage, inheritHistory } from '../../src/domain/heritage'
import { foundationOptions } from '../../src/domain/foundation'
import { createSuccessor } from '../../src/world'
import { parent, heir } from '../fixtures/saveV60'
import { TEST_NOW } from '../fixtures/career'

it('上一代成绩取自真实赛季，学籍保留创办人，不能再次建校', () => {
  const w = parent()
  expect(validHeritage(w)).toBe(true)
  expect(inheritHistory(w, heir.origin).ancestors[0]).toMatchObject({
    id: w.playerId, apps: 156, goals: 24, assists: 6, season: w.season - 1, school: true,
  })
  const next = createSuccessor(w, heir, TEST_NOW)
  expect(validHeritage(next)).toBe(true)
  expect(foundationOptions(next).find(o => o.id === 'school')?.reason).toBe('已建成')
  const d = next.office!.heritage!
  d.ancestors[0].school = false
  expect(validHeritage(next)).toBe(false)
  d.ancestors[0].school = true
  d.ancestors.push(d.ancestors[0])
  expect(validHeritage(next)).toBe(false)
})

it('冠军国家、年代和金球得主可追溯，不接受虚构国家或重复年份', () => {
  const w = createSuccessor(parent(), heir, TEST_NOW)
  const a = w.office!.heritage!.ancestors[0]
  a.champions = [{ season: 2025, country: 'ZZZ' }]
  expect(validHeritage(w)).toBe(false)
  a.champions[0].country = 'ENG'
  expect(validHeritage(w)).toBe(true)
  a.champions[0].season = 2026
  expect(validHeritage(w)).toBe(false)
  a.champions = []
  a.golden = [{ season: a.season, id: a.id, name: a.name, team: a.team }]
  expect(validHeritage(w)).toBe(true)
  a.golden.push(a.golden[0])
  expect(validHeritage(w)).toBe(false)
})
