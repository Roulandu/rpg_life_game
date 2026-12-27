import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { celebrationOptions } from '../../src/domain'
import { finalizeLiveMatch } from '../../src/engine/matchFinalize'
import { careerAction, playDay, resolveKeyMoment } from '../../src/engine'
import { autoResolveKeyMoments, finalizeMatchday } from '../../src/engine/keyMoments'
import { advanceLiveMatch } from '../../src/engine/liveMatch'
import { startWeek } from '../../src/engine/turn'
import { PLAN, readyWorld } from '../fixtures/matchday'
import type { CelebrationStyle, WorldState } from '../../src/domain'

function score() {
  const w = startWeek(readyWorld(1), PLAN).world
  const m = advanceLiveMatch(w)!
  resolveKeyMoment(w, m.keyMoments![0].id, 'shoot', { advance: false })
  expect(m.goals[0].scorerId).toBe(w.playerId)
  return w
}

function choose(w: WorldState, style: CelebrationStyle, index = 0, fixture = w.lastMatch!.fixtureId) {
  return careerAction(w, { type: 'celebrate', style, fixture, index })
}

function finish(w: WorldState) {
  autoResolveKeyMoments(w)
  finalizeMatchday(w)
  finalizeLiveMatch(w)
  return importWorld(exportWorld(w))
}

it('进球后锁定选择，刷新后只结算一次，跳过不默认选择且不改比分', () => {
  const w = score()
  const other = structuredClone(w)
  expect(choose(w, 'respect')).toBeNull()
  expect(choose(w, 'partner')).toBeNull()
  expect(choose(w, 'quiet', 0, 'old')).toBeNull()
  expect(choose(w, 'passion', 1)).toBeNull()
  expect(choose(w, 'passion')).toContain('激情庆祝')
  const live = importWorld(exportWorld(w))
  expect(choose(live, 'quiet')).toBeNull()
  expect(live.office!.celebrations!.passion).toBe(0)
  const final = finish(live)
  const skipped = finish(other)
  expect(final.office!.celebrations!.passion).toBe(1)
  expect(choose(final, 'passion')).toBeNull()
  expect(final.lastMatch!.homeGoals).toBe(skipped.lastMatch!.homeGoals)
  expect(final.players[w.playerId].reputation.fanbase).toBeCloseTo(skipped.players[w.playerId].reputation.fanbase + 2)
  expect(skipped.office!.celebrations!.passion).toBe(0)
})

it('搭档需同场且默契足够，拒绝冒领队友进球和伪造交互对象', () => {
  const w = score()
  const m = w.lastMatch!
  const player = m.lineups!.home.find(p => !p.isUser && p.position !== 'GK')!
  const pair = { id: player.id, name: player.nameZh!, games: 0, training: 0, links: 0, reunions: 0, apart: false }
  w.office!.duo = { active: player.id, pairs: [pair] }
  expect(choose(w, 'partner')).toBeNull()
  pair.training = 8
  m.goals[0].scorerId = player.id
  expect(choose(w, 'passion')).toBeNull()
  m.goals[0].scorerId = w.playerId
  expect(choose(w, 'partner')).toContain(player.nameZh!)
  const copy = importWorld(exportWorld(w))
  m.goals[0].celebration!.partner = w.playerId
  expect(() => importWorld(exportWorld(w))).toThrow()
  const result = finish(copy)
  expect(result.office!.celebrations!.partner).toBe(1)
  expect(result.lastMatch!.goals[0].celebration!.partner).toBe(player.id)
})

it('克制与致敬有不同反馈', () => {
  const w = score()
  const m = w.lastMatch!
  w.office!.transfers = [{ thread: 'a', fromId: m.awayId, toId: w.clubId, from: m.awayName, to: m.homeName,
    season: w.season, week: 1, day: 1, wage: 300, fee: 0, bonus: 0, commission: 0, kind: '签约' }]
  const quiet = structuredClone(w)
  expect(choose(quiet, 'quiet')).toContain('拒绝庆祝')
  expect(choose(w, 'respect')).toContain(m.awayName)
  const a = finish(w)
  const b = finish(quiet)
  expect(a.players[w.playerId].reputation.media).toBeCloseTo(b.players[w.playerId].reputation.media + 2)
  expect(b.office!.celebrations!.quiet).toBe(1)
})

it('国家队只提供通用选项，多粒本人进球可分别选择', () => {
  const w = readyWorld(42)
  w.week = 6
  w.day = 3
  expect(playDay(w, { autoResolve: false }).live).toBe(true)
  expect(celebrationOptions(w, w.lastMatch!)).toEqual(['passion', 'quiet'])
  const club = startWeek(readyWorld(4), PLAN).world
  autoResolveKeyMoments(club)
  advanceLiveMatch(club)
  const goals = club.lastMatch!.goals
  const mine = goals.map((g, i) => g.isUser ? i : -1).filter(i => i >= 0)
  expect(mine).toHaveLength(2)
  expect(choose(club, 'passion', mine[0])).toBeTruthy()
  expect(choose(club, 'quiet', mine[1])).toBeTruthy()
  const reloaded = importWorld(exportWorld(club))
  finalizeLiveMatch(reloaded)
  finalizeLiveMatch(reloaded)
  expect(reloaded.office!.celebrations).toMatchObject({ passion: 1, quiet: 1 })
})
