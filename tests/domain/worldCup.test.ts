import { expect, it } from 'vitest'
import { cupDraw, cupGroups, cupQualified, cupWeeks, nextWorldCup, competitionWeeks } from '../../src/domain'

it('四季一届，15 国三组、每组五轮各轮一队轮空，周三避开既有比赛', () => {
  expect([2026, 2029, 2030].map(nextWorldCup)).toEqual([2029, 2029, 2033])
  expect(cupWeeks.filter(t => Object.values(competitionWeeks).flat().includes(t))).toEqual([])
  const cup = cupDraw(7, 2029)
  expect(cup).toEqual(cupDraw(7, 2029))
  expect(new Set(cup.groups.flat()).size).toBe(15)
  expect(new Set(cup.games.map(g => [g.home, g.away].sort().join('/'))).size).toBe(30)
  for (const week of cupWeeks.slice(0, 5)) {
    expect(new Set(cup.games.filter(g => g.week === week).flatMap(g => [g.home, g.away])).size).toBe(12)
  }
  expect(cupQualified(cup)).toEqual([])
  for (const g of cup.games) g.score = [0, 0]
  const groups = cupGroups(cup)
  const selected = cupQualified(cup)
  expect(groups.flat().every(row => row.points === 4 && row.played === 4)).toBe(true)
  expect(selected).toHaveLength(8)
  for (const group of groups) expect(selected).toEqual(expect.arrayContaining(group.slice(0, 2).map(r => r.code)))
  expect(selected.filter(code => groups.some(g => g[2].code === code))).toHaveLength(2)
})
