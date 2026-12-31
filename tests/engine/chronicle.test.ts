import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { seasonTurns, museumItems } from '../../src/domain'
import { playDay } from '../../src/engine'
import { archiveGame } from '../../src/engine/chronicle'
import { generateWorld } from '../../src/world'
import { TEST_NOW, testOptions } from '../fixtures/career'

it.each(['GK', 'CB', 'CM', 'ST'] as const)('%s 赛季后保留三场独立转折并可追溯', position => {
  const w = generateWorld(testOptions({ seed: 68, position }), TEST_NOW)
  const year = w.season
  const ids = new Set<string>()
  while (w.season === year) {
    playDay(w, { autoResolve: true })
    const m = w.lastMatch
    if (m?.status === 'final') ids.add(m.fixtureId)
  }
  const saved = importWorld(exportWorld(w))
  const turns = seasonTurns(saved, year)
  expect(new Set(turns.map(g => g.fixture)).size).toBe(3)
  expect(turns.every(g => ids.has(g.fixture) && g.season === year && g.opponent)).toBe(true)
  expect(turns.map(g => g.week)).toEqual(turns.map(g => g.week).sort((a, b) => a - b))
  const games = saved.office!.chronicle!.games!
  expect(games.filter(g => !g.minutes).every(g => !g.tags.length)).toBe(true)
  expect(games.filter(g => g.tags.includes('首次首发')).length).toBe(Number(games.some(g => g.started)))
  if (games.some(g => g.started)) expect(museumItems(saved).some(i => i.title === '首次首发')).toBe(true)
})

it('重复记录同一场不增加档案，当前赛季比分篡改拒绝导入', () => {
  const w = generateWorld(testOptions({ seed: 68 }), TEST_NOW)
  while (!w.lastMatch) playDay(w, { autoResolve: true })
  archiveGame(w, w.lastMatch)
  expect(w.office!.chronicle!.games).toHaveLength(1)
  w.office!.chronicle!.games![0].scored++
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('同场既有争顶又有扑救，门将高光必须指向成功扑救', () => {
  const w = generateWorld(testOptions({ seed: 68, position: 'GK' }), TEST_NOW)
  const p = w.players[w.playerId]
  for (let i = 0; i < 335; i++) {
    w.weekPlan.training = p.fitness < 60 ? 'recovery' : 'technical'
    playDay(w, { autoResolve: true })
  }
  const saves = w.office!.chronicle!.games!.filter(g => g.tags.some(t => t.includes('关键扑救')))
  expect(saves.length).toBeGreaterThan(1)
  for (const g of saves) expect(g.action).toContain('门前的考验')
})
