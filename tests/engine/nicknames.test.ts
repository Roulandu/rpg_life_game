import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { foreignOffers, signAbroad } from '../../src/engine'
import { recordNickname } from '../../src/engine/nicknames'
import { advanceWeek } from '../../src/engine/turn'
import { createLeaguesAndClubs } from '../../src/world'
import { PLAN, readyWorld } from '../fixtures/matchday'

it('实际终场触发，重现不重复奖励，变化后保留首次证据与跨国履历', () => {
  const w = advanceWeek(readyWorld(4), PLAN).world
  const m = w.lastMatch!
  const log = w.office!.nicknames!
  expect(log[0]).toMatchObject({ key: 'brace', count: 1, first: { goals: [63, 72] } })
  const fan = w.players[w.playerId].reputation.fanbase
  const notices = () => w.news.filter(n => n.id.startsWith('nickname:'))
  expect(notices()).toHaveLength(1)
  recordNickname(w, m)
  expect(log[0].count).toBe(1)
  recordNickname(w, { ...m, fixtureId: 'again' })
  expect(log[0]).toMatchObject({ count: 2, first: { fixture: m.fixtureId }, latest: { fixture: 'again' } })
  expect(w.players[w.playerId].reputation.fanbase).toBe(fan)
  expect(notices()).toHaveLength(1)
  const side = m.homeId === w.clubId ? 'home' : 'away'
  const goal = { minute: 88, side, scorerId: w.playerId, scorerName: '本人', isUser: true } as const
  const winner = { ...m, fixtureId: 'winner', goals: [goal], userGoals: 1,
    homeGoals: Number(side === 'home'), awayGoals: Number(side === 'away') }
  recordNickname(w, winner)
  expect(log.map(row => row.key)).toEqual(['late', 'brace'])
  expect(w.players[w.playerId].reputation.fanbase).toBeCloseTo(fan + 2)
  expect(notices()).toHaveLength(2)
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(importWorld(exportWorld(w)).office!.nicknames).toEqual(log)
})

it('未上场、直播、他人进球及绝杀后被扳平不会误发外号', () => {
  const w = readyWorld(4)
  const m = advanceWeek(w, PLAN).world.lastMatch!
  recordNickname(w, { ...m, status: 'live' })
  recordNickname(w, { ...m, userPlayed: false })
  recordNickname(w, { ...m, goals: m.goals.filter(g => g.scorerId !== w.playerId) })
  const first = m.goals.find(g => g.scorerId === w.playerId)!
  const equal = m.goals.find(g => g.side !== first.side)!
  recordNickname(w, { ...m, homeGoals: 1, awayGoals: 1, userGoals: 1,
    goals: [{ ...first, minute: 88 }, { ...equal, minute: 90 }] })
  expect(w.office!.nicknames).toEqual([])
})
