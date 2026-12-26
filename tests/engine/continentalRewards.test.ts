import { expect, it } from 'vitest'
import { importWorld, exportWorld } from '../../src/db'
import { competitionWeeks, type WorldState } from '../../src/domain'
import { playDay, endSeason } from '../../src/engine'
import { continentalDay } from '../../src/engine/continental'
import { startUserMatch } from '../../src/engine/liveMatch'
import { finishInternational } from '../../src/engine/internationalMatch'
import { generateWorld } from '../../src/world'
import { TEST_NOW, testOptions } from '../fixtures/career'

function tournament(clubId = 'club:ENG:1:01') {
  const w = generateWorld(testOptions({ seed: 2, clubId }), TEST_NOW)
  const p = w.players[w.playerId]
  for (const key of Object.keys(p.attributes) as (keyof typeof p.attributes)[]) p.attributes[key] = 92
  w.international!.qualified = [1, 2, 3, 4].map(n => 'club:ENG:1:0' + n)
  playDay(w, { autoResolve: true })
  return w
}

function playRound(w: WorldState, week: number) {
  w.week = week
  w.day = 3
  const player = w.players[w.playerId]
  player.fitness = 100
  player.injury = null
  playDay(w, { autoResolve: true })
}

function verifyDraw(w: WorldState) {
  const cup = w.international!.cup!
  expect(new Set(cup.teams.map(t => t.id)).size).toBe(16)
  for (let n = 0; n < 16; n += 4) {
    const group = cup.teams.slice(n, n + 4).map(t => t.id)
    const games = cup.games.slice(0, 48).filter(g => group.includes(g.home))
    expect(games).toHaveLength(12)
    expect(games.every(g => group.includes(g.away) && g.home !== g.away)).toBe(true)
    expect(new Set(games.map(g => g.home + '/' + g.away)).size).toBe(12)
  }
}

it('双循环到决赛的奖金、洲际声望、还债与荣誉只登记一次', () => {
  const w = tournament()
  for (const week of competitionWeeks.continental.slice(0, 8)) playRound(w, week)
  verifyDraw(w)
  const ledger = w.finance.ledger.filter(row => row.label.startsWith('洲际杯'))
  expect(ledger.map(row => row.amount)).toEqual([1000000, 500000, ...Array(5).fill(100000)])
  const before = w.players[w.playerId].reputation.continental
  w.finance.balance = 0
  w.finance.debt = 100000
  const resumed = importWorld(exportWorld(w))
  playRound(w, 37)
  playRound(resumed, 37)
  expect(resumed.international!.cup).toEqual(w.international!.cup)
  expect(w.international!.cup!.champion).toBe(w.clubId)
  expect(w.finance.balance).toBe(2900000)
  expect(w.finance.debt).toBe(0)
  expect(w.players[w.playerId].reputation.continental).toBeGreaterThanOrEqual(before + 6)
  expect(finishInternational(w, w.lastMatch)).toBe(false)
  expect(w.finance.ledger.filter(e => e.label === '洲际杯冠军奖金')).toHaveLength(1)
  expect(w.news.filter(n => n.title === '洲际杯冠军')).toHaveLength(1)
  expect(endSeason(w).awards).toContain('洲际杯冠军')
  expect(endSeason(w).awards).not.toContain('洲际杯冠军')
})

it('背景决赛公布赢家，不补发个人奖金，不重复发新闻', () => {
  const w = tournament('club:ENG:2:01')
  for (const week of competitionWeeks.continental) playRound(w, week)
  w.day = 3
  expect(continentalDay(w)).toBe(false)
  const news = w.news.filter(n => n.title === '洲际杯冠军')
  expect(news).toHaveLength(1)
  const cup = w.international!.cup!
  expect(news[0].body).toContain(cup.teams.find(t => t.id === cup.champion)!.name)
  expect(w.finance.ledger.some(row => row.label.startsWith('洲际杯'))).toBe(false)
})

it('同场同结果，客场和中立场比主场额外扣五点体能', () => {
  const start = tournament()
  start.week = 3
  start.day = 3
  expect(continentalDay(start)).toBe(true)
  const live = start.international!.live!
  const home = start.clubId
  const away = live.opponent.id
  const settle = (homeId: string, awayId: string, neutral: boolean) => {
    const w = structuredClone(start)
    w.fixtures[live.fixtureId].neutral = neutral
    const report = startUserMatch(w, w.fixtures[live.fixtureId])
    Object.assign(report, { status: 'final', homeId, awayId, homeGoals: 0, awayGoals: 0, userGoals: 0 })
    expect(finishInternational(w, report)).toBe(true)
    expect(w.finance.ledger.some(row => row.label.startsWith('洲际杯'))).toBe(false)
    return w.players[w.playerId].fitness
  }
  const usual = settle(home, away, false)
  expect(settle(away, home, false)).toBe(usual - 5)
  expect(settle(home, away, true)).toBe(usual - 5)
})