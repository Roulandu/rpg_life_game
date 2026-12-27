import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { generateFixtures, cupDraw, cupWeeks, nations, cupQualified } from '../../src/domain'
import { playDay } from '../../src/engine'
import { collectAwards } from '../../src/engine/seasonAwards'
import { worldCupDay } from '../../src/engine/worldCup'
import { worldYear } from '../fixtures/saveV51'

it('成年队征召进入直播，读档与跳过同分，球员俱乐部统计独立', () => {
  const w = worldYear()
  const draw = cupDraw(w.seed, w.season)
  const code = nations.find(n => n.nameZh === w.players[w.playerId].nationality)!.code
  const game = draw.games.find(g => g.home === code || g.away === code)!
  w.week = game.week
  w.day = 3
  const before = structuredClone(w.players[w.playerId].seasonStats)
  const direct = structuredClone(w)
  playDay(direct, { autoResolve: true })
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(w.lastMatch!.fixtureId).toBe(game.id)
  const saved = importWorld(exportWorld(w))
  playDay(saved, { autoResolve: true })
  expect(saved.office!.worldCups).toEqual(direct.office!.worldCups)
  expect(saved.office!.worldCups![0].games.find(g => g.id === game.id)?.played).toBe(true)
  expect(saved.international!.matches[0].tier).toBe('成年队')
  expect(saved.players[w.playerId].seasonStats).toEqual(before)
  expect(importWorld(exportWorld(saved))).toEqual(saved)
})

it('无征召仍完整进行两届，按八强淘汰至冠军，重复推进不重复记分', () => {
  const w = worldYear(1)
  w.players[w.playerId].age = 17
  for (let i = 0; i < 5; i++) {
    w.season = 2029 + i
    for (const week of cupWeeks) {
      w.week = week
      w.day = 3
      expect(worldCupDay(w, true)).toBe(false)
      worldCupDay(w, true)
    }
  }
  expect(w.office!.worldCups!.map(c => c.season)).toEqual([2033, 2029])
  for (const c of w.office!.worldCups!) {
    expect(c.games).toHaveLength(37)
    expect(c.games.every(g => g.score && !g.played)).toBe(true)
    expect(c.games[36].winner).toBeTruthy()
    expect(c.games.slice(30, 34).flatMap(g => [g.home, g.away]).sort()).toEqual(cupQualified(c).sort())
  }
  expect(importWorld(exportWorld(w)).office!.worldCups).toEqual(w.office!.worldCups)
})

it('完整七场后点球夺冠仅计实际参赛球员，冠军与点球可往返', () => {
  const w = worldYear(28)
  const p = w.players[w.playerId]
  for (const week of cupWeeks) {
    w.week = week
    w.day = 3
    p.fitness = 100
    playDay(w, { autoResolve: true })
  }
  const cup = w.office!.worldCups![0]
  expect(cup.games.filter(g => g.played)).toHaveLength(7)
  expect(cup.games[36]).toMatchObject({ score: [1, 1], extra: [0, 0], penalties: [4, 5], winner: 'CHN' })
  expect(collectAwards(w, p, undefined, 0, 0)).toContain('世界大赛冠军')
  expect(importWorld(exportWorld(w)).office!.worldCups![0]).toEqual(cup)
  for (const g of cup.games) delete g.played
  expect(collectAwards(w, p, undefined, 0, 0)).not.toContain('世界大赛冠军')
})

it('真实赛历周三有联赛，资格赛改周六，直播与恢复不吞联赛或重复结算', () => {
  const w = worldYear(28)
  w.fixtures = generateFixtures(w.leagues, w.seed, w.season)
  const game = cupDraw(w.seed, w.season).games.find(g => [g.home, g.away].includes('CHN'))!
  w.week = game.week
  w.day = 3
  playDay(w, { autoResolve: true })
  expect(w.lastMatch!.fixtureId).toContain('fixture:league:')
  expect(w.office!.worldCups![0].games.find(g => g.id === game.id)?.score).toBeUndefined()
  w.day = 6
  w.players[w.playerId].fitness = 100
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(w.lastMatch!.fixtureId).toBe(game.id)
  const restored = importWorld(exportWorld(w))
  playDay(restored, { autoResolve: true })
  expect(restored.international!.matches.filter(m => m.week === game.week)).toHaveLength(1)
  expect(restored.office!.worldCups![0].games.find(g => g.id === game.id)?.played).toBe(true)
  expect(restored.players[w.playerId].seasonStats.appearances).toBe(1)
})
