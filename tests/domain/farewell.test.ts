import { expect, it } from 'vitest'
import { farewellHosts, farewellGuests, farewellView } from '../../src/domain'
import { careerAction } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('只邀请可识别的故人，宿敌开放单挑，搭档参与提高传切机会', () => {
  const w = readyWorld()
  const mate = w.clubs[w.clubId].squadIds.map(id => w.players[id]).find(p => !p.isUser && p.position !== 'GK')!
  careerAction(w, { type: 'partner', id: mate.id })
  expect(farewellHosts(w)).toEqual([])
  w.retired = true
  const host = farewellHosts(w)[0]
  const guests = farewellGuests(w, host.id)
  expect(guests.some(g => g.id === w.playerId)).toBe(false)
  const pair = guests.find(g => g.id === mate.id)!
  const rival = guests.find(g => g.id === w.office!.rival!.id)!
  expect(pair.role).toBe('搭档')
  expect(rival.role).toBe('宿敌')
  const game = { host, season: w.season, week: w.week, guests: [pair, rival], choices: [] }
  const view = farewellView(w, game)
  expect(view.options.map(o => o.id)).toContain('duel')
  const solo = farewellView(w, { ...game, guests: [] })
  expect(solo.options.map(o => o.id)).not.toContain('duel')
  expect(view.options.find(o => o.id === 'pass')!.chance).toBeGreaterThan(solo.options.find(o => o.id === 'pass')!.chance)
})
