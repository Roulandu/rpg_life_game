import { expect, it } from 'vitest'
import { buildWeekSnapshot } from '../../src/llm/prompt'
import { readyWorld } from '../fixtures/matchday'

it('回归: 双赛周先提示周中杯赛，现金和欠款分别叙述', () => {
  const w = readyWorld()
  const league = Object.values(w.fixtures).find(f => f.homeId === w.clubId)!
  const other = Object.keys(w.clubs).find(id => id !== league.awayId && id !== w.clubId)!
  w.fixtures = {
    aaa: { ...league, day: 7, id: 'aaa' },
    zzz: { ...league, day: 3, id: 'zzz', competitionId: 'cup:ENG', awayId: other },
  }
  w.finance.debt = 200
  const text = buildWeekSnapshot(w, null, null)
  expect(text).toContain('国内杯')
  expect(text).toContain(w.clubs[other].nameZh)
  expect(text).toContain('欠款')
})
