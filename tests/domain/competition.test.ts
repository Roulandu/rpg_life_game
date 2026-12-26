import { expect, it } from 'vitest'
import { assertWorld, fixtureDayOf, internationalWeeks } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('同周双赛合法，同队同日重复出赛拒绝导入', () => {
  const w = readyWorld()
  const game = Object.values(w.fixtures).find(f => f.week === 4)!
  const cup = { ...game, id: 'cup:ENG:extra', competitionId: 'cup:ENG', round: 1, day: 3 }
  w.fixtures[cup.id] = cup
  expect(() => assertWorld(w)).not.toThrow()
  cup.day = fixtureDayOf(game)
  expect(() => assertWorld(w)).toThrow(/同日/)
})

it('国内杯、洲际杯和国家队窗口均避开周中联赛', async () => {
  const { competitionWeeks, competitionStage } = await import('../../src/domain')
  const weeks = [...competitionWeeks.domestic, ...competitionWeeks.continental, ...internationalWeeks]
  expect(new Set(weeks).size).toBe(weeks.length)
  expect(weeks.every(week => week % 5 !== 0)).toBe(true)
  expect(competitionStage('continental', 7)).toBe('八强')
  expect(competitionStage('cup:ESP', 6)).toBe('决赛')
  expect(competitionStage('league:ENG:1', 12)).toBe('第 12 轮')
})

it('附加赛首回合由低排位队主场开球，总分必须按球队换位相加', () => {
  const w = readyWorld()
  const game = { home: 'A', away: 'B', a: 4, b: 1, week: 38, winner: 'A',
    legs: [[1, 2], [2, 0]] as [[number, number], [number, number]] }
  w.international!.playoffs = [game]
  expect(() => assertWorld(w)).not.toThrow()
  game.a = 3
  expect(() => assertWorld(w)).toThrow()
})
it('洲际杯奖励只覆盖六轮小组赛和三轮淘汰赛', async () => {
  const { continentalPrize } = await import('../../src/domain/competition')
  expect(continentalPrize(0)).toBeUndefined()
  expect(continentalPrize(1)).toEqual(continentalPrize(6))
  expect(continentalPrize(9)).toMatchObject({ amount: 3000000, reputation: 6 })
  expect(continentalPrize(10)).toBeUndefined()
})
