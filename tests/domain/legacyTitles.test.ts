import { expect, it } from 'vitest'
import { legacyTitles, type SeasonSummary, type WorldState } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'
import { recordDeal } from '../../src/engine/transferLog'

function career(count: number) {
  const w = readyWorld(12)
  const p = w.players[w.playerId]
  for (let i = 0; i < count; i++) {
    const season = w.season++
    w.seasonSummaries.push({
      season, clubId: w.clubId, clubName: '家乡队', tier: 2, leaguePosition: 2, appearances: 30,
      goals: 4, assists: 2, awards: [], averageRating: 7,
    })
    p.careerStats.push({ ...p.seasonStats, season, appearances: 30, starts: 10 })
  }
  w.retired = true
  return w
}

function names(w: WorldState) {
  return legacyTitles(w)!.titles.map(t => t.name)
}

it('在役不提前发奖，退役可同时收获四个结局，逐项给出真实依据', () => {
  const w = career(7)
  w.retired = false
  expect(legacyTitles(w)).toBeNull()
  w.retired = true
  expect(names(w)).toEqual(['一人一城', '无冕之王', '超级替补', '平凡的伟大'])
  const recap = legacyTitles(w)!
  expect(recap.apps).toBe(210)
  expect(recap.titles.find(t => t.name === '超级替补')?.reason).toContain('140')
  expect(recap.titles.every(t => t.reason.length > 5)).toBe(true)
})

it('跨赛季低谷后重返主力，从低级别到顶级联赛冠军，世界大赛冠军只读本人荣誉', () => {
  const w = career(3)
  const [first, second, last] = w.seasonSummaries
  first.appearances = 4
  second.tier = 1
  last.tier = 1
  last.leaguePosition = 1
  last.awards = ['英伦超级联赛冠军', '世界大赛冠军']
  expect(names(w)).toEqual(['草根奇迹', '国家英雄', '浴火重生', '超级替补'])
  last.awards = ['国内杯冠军']
  last.leaguePosition = 2
  expect(names(w)).toEqual(['浴火重生', '超级替补'])
})

it('拒绝报价不会破坏一人一城，租借和跨国成交按球队身份去重', () => {
  const w = career(6)
  for (let i = 0; i < 4; i++) {
    const offer = { id: 'offer' + i, clubId: 'club:FRA:1:0' + (i + 1), name: '同名队', wage: 500, fee: 0, bonus: 0 }
    recordDeal(w, offer, '拒绝')
    if (!i) expect(names(w)).toContain('一人一城')
    else recordDeal(w, offer, i === 1 ? '租借' : '签约')
  }
  expect(names(w)).toContain('浪迹天涯')
  expect(names(w)).not.toContain('一人一城')
})

it('缺失或矛盾的赛季记录不猜测替补次数，重复赛季不累加，仍给出回顾', () => {
  const w = career(1)
  w.seasonSummaries.push(structuredClone(w.seasonSummaries[0]))
  w.players[w.playerId].careerStats[0].starts = -1
  w.seasonSummaries.push({ season: 2000 } as SeasonSummary)
  expect(legacyTitles(w)).toMatchObject({ apps: 30, years: 1, titles: [] })
  w.seasonSummaries = []
  expect(legacyTitles(w)).toMatchObject({ years: 0, titles: [] })
})

it('不足半数替补不授称号，首季顶级也不能凭降级再升级冒领草根', () => {
  const w = career(4)
  for (const s of w.players[w.playerId].careerStats) s.starts = 16
  w.seasonSummaries[0].tier = 1
  Object.assign(w.seasonSummaries[3], { tier: 1, leaguePosition: 1, awards: ['联赛冠军'] })
  expect(names(w)).toEqual([])
})
