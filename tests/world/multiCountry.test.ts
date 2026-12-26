import { expect, it } from 'vitest'
import { COUNTRY_PACKS, STARTING_CLUBS, generateWorld } from '../../src/world'
import { exportWorld, importWorld } from '../../src/db'
import { competitionWeeks, nationalPools } from '../../src/domain'
import { NO_SPACE_NATIONALITIES } from '../../src/world'
import { playDay } from '../../src/engine'
import { TEST_NOW, testOptions } from '../fixtures/career'

it('15 个国家都可开局，每档只展开当地 40 队，杯赛和姓名使用本国数据', () => {
  expect(COUNTRY_PACKS.length).toBeGreaterThanOrEqual(15)
  for (const pack of COUNTRY_PACKS) {
    const start = STARTING_CLUBS.find(c => c.id.startsWith('club:' + pack.code + ':'))!
    const w = generateWorld(testOptions({ clubId: start.id }), TEST_NOW)
    expect(Object.keys(w.clubs)).toHaveLength(40)
    expect(Object.values(w.clubs).every(c => c.countryCode === pack.code)).toBe(true)
    expect(Object.values(w.players).filter(p => p.nationality === pack.nameZh).length).toBeGreaterThan(350)
    expect(Object.keys(w.fixtures)).toHaveLength(760)
    playDay(w, { autoResolve: true })
    expect(Object.values(w.fixtures).filter(f => f.competitionId === 'cup:' + pack.code)).toHaveLength(8)
  }
}, 20000)

it.each(COUNTRY_PACKS)('$code 城市、姓名与国内杯完整签表写入并恢复', pack => {
  const starts = STARTING_CLUBS.filter(s => s.country === pack.nameZh)
  expect(new Set(starts.map(s => s.id)).size).toBe(3)
  const w = generateWorld(testOptions({ clubId: starts[0].id }), TEST_NOW)
  playDay(w, { autoResolve: true })
  for (const week of competitionWeeks.domestic) {
    w.week = week
    w.day = 3
    playDay(w, { autoResolve: true })
  }
  const loaded = importWorld(exportWorld(w))
  const cup = Object.values(loaded.fixtures).filter(f => f.competitionId === 'cup:' + pack.code)
  expect(cup).toHaveLength(39)
  expect(cup.every(f => f.decider && loaded.clubs[f.decider.winnerId])).toBe(true)
  expect(new Set(cup.flatMap(f => [f.homeId, f.awayId])).size).toBe(40)
  expect(pack.clubs.every(c => loaded.clubs[c.id].city === c.city)).toBe(true)
  const pool = nationalPools[pack.nameZh]
  const names = new Set(pool.first.flatMap(first => pool.last.map(last =>
    NO_SPACE_NATIONALITIES.has(pack.nameZh) ? last + first : first + ' ' + last)))
  const locals = Object.values(loaded.players).filter(p => !p.isUser && p.nationality === pack.nameZh)
  expect(locals.length).toBeGreaterThan(350)
  expect(locals.every(p => names.has(p.name) && p.nameZh === w.players[p.id].nameZh)).toBe(true)
})
