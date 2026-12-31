import { computeLeagueTable, museumItems, type GameRecord } from '../../src/domain'
import { expect, it } from 'vitest'
import { matchStakes, clubIdentity, seasonTurns } from '../../src/domain/chronicle'
import { readyWorld } from '../fixtures/matchday'

it('不能用能力替代实战，区分半决赛和决赛', () => {
  const w = readyWorld()
  expect(clubIdentity(w)).toContain('无名新人')
  expect(seasonTurns(w, w.season)).toEqual([])
  const f = { ...Object.values(w.fixtures)[0], competitionId: 'cup:ENG', round: 5 }
  expect(matchStakes(w, f)).toContain('半决赛')
  expect(matchStakes(w, { ...f, round: 6 })).toContain('国内杯 · 决赛')
  expect(matchStakes(w, { ...f, competitionId: 'national' })).toContain('国家队')
})

it('收官按当前积分和升降名额区分争冠、升级、保级、无压力', () => {
  const w = readyWorld()
  for (const league of Object.values(w.leagues)) {
    const table = computeLeagueTable(w, league.id)
    const f = Object.values(w.fixtures).find(g => g.competitionId === league.id && g.week === w.totalWeeks)!
    w.clubId = table[0].clubId
    expect(matchStakes(w, f)).toContain('争冠')
    w.clubId = table[8].clubId
    expect(matchStakes(w, f)).toBe('联赛 · 第 38 轮')
    if (league.relegationSlots) {
      w.clubId = table.at(-1)!.clubId
      expect(matchStakes(w, f)).toContain('保级')
    }
    if (league.promotionSlots) {
      w.clubId = table[3].clubId
      expect(matchStakes(w, f)).toContain('升级')
    }
  }
})

it('身份只看本队真实出场及评分，冠军出处指向决赛', () => {
  const w = readyWorld()
  const game: GameRecord = {
    fixture: 'cup1', club: w.clubId, own: '主队', opponent: '客队', stage: '国内杯 · 决赛',
    season: w.season, week: 34, day: 3, started: true, minutes: 90, scored: 1, conceded: 0,
    goals: 0, assists: 0, rating: 8.1, tags: [], person: '林远',
  }
  const games = [game]
  w.office!.chronicle = { games }
  expect(clubIdentity(w)).toBe('一线队新人')
  w.seasonSummaries.push({ season: w.season, clubId: w.clubId, clubName: '主队', tier: 1,
    leaguePosition: 6, appearances: 6, goals: 0, assists: 2, averageRating: 7, awards: ['国内杯冠军'] })
  expect(museumItems(w).find(i => i.kind === 'cup')?.detail).toContain('全场最佳 林远')
  for (const [target, name] of [[10, '常规主力'], [30, '球队核心'], [100, '俱乐部传奇']] as const) {
    while (games.length < target) games.push({ ...game, fixture: 'cup' + (games.length + 1) })
    expect(clubIdentity(w)).toBe(name)
  }
  w.clubId = 'other'
  expect(clubIdentity(w)).toBe('无名新人')
  w.office!.chronicle.partial = true
  expect(clubIdentity(w)).toBe('履历续记')
})
