import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { museumItems } from '../../src/domain'
import { careerAction, foreignOffers, signAbroad } from '../../src/engine'
import { remember } from '../../src/engine/museum'
import { startWeek } from '../../src/engine/turn'
import { createLeaguesAndClubs } from '../../src/world'
import { PLAN, readyWorld } from '../fixtures/matchday'
import { saveV47 } from '../fixtures/saveV47'

it('每季可重温一次，跨国和读档保留，不允许借直播、虚构荣誉和退役刷士气', () => {
  expect(remember(readyWorld(), 'missing')).toBeNull()
  const w = importWorld(exportWorld(saveV47()))
  const id = museumItems(w).find(i => i.title === '联赛金靴')!.id
  const action = { type: 'remember', id } as const
  expect(careerAction(startWeek(w, PLAN).world, action)).toBeNull()
  const before = w.players[w.playerId].morale
  expect(careerAction(w, action)).toContain('联赛金靴')
  expect(w.players[w.playerId].morale).toBe(before + 2)
  expect(careerAction(w, action)).toBeNull()
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  const copy = importWorld(exportWorld(w))
  expect(copy.office!.museum).toEqual({ featured: id, season: w.season })
  expect(careerAction(copy, action)).toBeNull()
  copy.season++
  copy.retired = true
  expect(careerAction(copy, action)).toBeNull()
  copy.retired = false
  copy.players[copy.playerId].morale = 99
  expect(careerAction(copy, action)).toBeTruthy()
  expect(copy.players[copy.playerId].morale).toBe(100)
})
