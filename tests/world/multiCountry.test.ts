import { expect, it } from 'vitest'
import { COUNTRY_PACKS, STARTING_CLUBS, generateWorld } from '../../src/world'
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
