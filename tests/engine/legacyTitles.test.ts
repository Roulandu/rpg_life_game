import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { legacyTitles } from '../../src/domain'
import { endSeason } from '../../src/engine'
import { saveV52 } from '../fixtures/saveV52'

it('历史生涯最后一季进入结局，打开结局不改存档，往返后相同', () => {
  const w = importWorld(exportWorld(saveV52()))
  const p = w.players[w.playerId]
  p.age = 37
  p.birthYear = w.season - 37
  p.seasonStats.appearances = 34
  p.seasonStats.starts = 3
  const last = endSeason(w)
  expect(last.retired).toBe(true)
  const before = structuredClone(w)
  const recap = legacyTitles(w)!
  expect(recap.titles.map(t => t.name)).toContain('超级替补')
  expect(w).toEqual(before)
  expect(legacyTitles(importWorld(exportWorld(w)))).toEqual(recap)
})
