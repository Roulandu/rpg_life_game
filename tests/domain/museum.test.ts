import { expect, it } from 'vitest'
import { careerFilm, museumItems } from '../../src/domain'
import { advanceWeek } from '../../src/engine/turn'
import { PLAN, readyWorld } from '../fixtures/matchday'
import { saveV47 } from '../fixtures/saveV47'

it('按赛季区分同名奖杯，联赛亚军需有出场，重复摘要不重复计数', () => {
  const w = saveV47()
  w.seasonSummaries.push(structuredClone(w.seasonSummaries[0]))
  const items = museumItems(w)
  expect(items.filter(i => i.kind === 'cup')).toHaveLength(3)
  expect(items.filter(i => i.kind === 'medal').map(i => i.title)).toContain('联赛亚军银牌')
  expect(items.some(i => i.title === '联赛金靴')).toBe(true)
  expect(items.filter(i => i.title === '联赛出场 50 次')).toHaveLength(1)
  expect(new Set(items.map(i => i.id)).size).toBe(items.length)
  w.seasonSummaries[1].appearances = 0
  expect(museumItems(w).some(i => i.title === '联赛亚军银牌')).toBe(false)
})

it('首秀与首球来自实际联赛统计，空档不编造比赛，退役片尾不重复累计', () => {
  const fresh = readyWorld(4)
  expect(museumItems(fresh)).toEqual([])
  const w = advanceWeek(fresh, PLAN).world
  const rows = museumItems(w)
  expect(rows.map(r => r.title)).toEqual(expect.arrayContaining(['联赛首秀', '联赛首球']))
  const old = saveV47()
  old.retired = true
  const rival = old.office!.rival!
  rival.wins = 1
  const before = structuredClone(old)
  const film = careerFilm(old)
  expect(film.some(c => c.body.includes(rival.name))).toBe(true)
  expect(film.at(-1)?.title).toBe('挂靴之后')
  expect(film.at(-1)?.body).toContain('50 次出场')
  expect(careerFilm(old)).toEqual(film)
  expect(old).toEqual(before)
})

it('纪录片可回看真实里程碑、转会及国家队出场，不计谈判和报价', () => {
  const w = saveV47()
  const archived = { thread: 'a', fromId: 'old', toId: w.clubId, from: '旧城', to: '新城',
    season: 2025, week: 3, day: 1, wage: 300, fee: 0, bonus: 0, commission: 0 }
  w.office!.transfers = [{ ...archived, kind: '签约' }, { ...archived, kind: '拒绝', to: '未加盟队' }]
  w.international!.matches = [{ season: 2025, week: 6, tier: 'U17', opponent: '日本',
    scored: 1, conceded: 0, minutes: 20, goals: 0, assists: 0 }]
  const film = JSON.stringify(careerFilm(w))
  expect(film).toContain('联赛出场 50 次')
  expect(film).toContain('旧城')
  expect(film).toContain('日本')
  expect(film).not.toContain('未加盟队')
})
