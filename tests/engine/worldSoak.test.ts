import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { foreignOffers, foreignStandings, playDay, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

type World = ReturnType<typeof readyWorld>

function checkpoint(w: World) {
  const ids = Object.values(w.clubs).flatMap(c => c.squadIds)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids.length).toBe(Object.keys(w.players).length)
  expect(Object.values(w.clubs).every(c => c.squadIds.every(id => w.players[id]?.clubId === c.id))).toBe(true)
  const raw = exportWorld(w)
  expect(new TextEncoder().encode(raw).length).toBeLessThan(5_000_000)
  return importWorld(raw)
}

function transfer(w: World) {
  const o = foreignOffers(w)[0]
  const code = o.clubId.split(':')[1]
  const before = [1, 2].map(tier => foreignStandings(w, code, tier))
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect([1, 2].map(tier => foreignStandings(w, code, tier))).toEqual(before)
  return checkpoint(w)
}

it('连续五季十次跨国，注册完整、积分连续且每次转会和换季存档低于 5 MB', () => {
  let w = readyWorld(1)
  for (let i = 0; i < 5; i++) {
    const season = w.season
    w = transfer(w)
    while (w.week < 19) playDay(w, { autoResolve: true })
    w = transfer(w)
    while (w.season === season && !w.retired) playDay(w, { autoResolve: true })
    expect(w.season).toBe(season + 1)
    w = checkpoint(w)
  }
  expect(w.seasonSummaries).toHaveLength(5)
}, 60000)