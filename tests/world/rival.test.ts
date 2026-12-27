import { expect, it } from 'vitest'
import { selectLineup } from '../../src/domain'
import { generateWorld } from '../../src/world/generator'
import { TEST_NOW, testOptions } from '../fixtures/career'

it.each([1, 42, 2026])('种子 %i 从其他俱乐部挑选同国籍的真实球员', seed => {
  const create = () => generateWorld(testOptions({ seed }), TEST_NOW)
  const w = create()
  const r = w.office!.rival
  expect(r).toBeDefined()
  expect(r).toEqual(create().office!.rival)
  const p = w.players[r!.id]
  expect(p.isUser).toBe(false)
  expect(p.clubId).not.toBe(w.clubId)
  expect(p.nationality).toBe(w.players[w.playerId].nationality)
  expect(w.clubs[p.clubId].squadIds).toContain(p.id)
})

it('年龄接近时优先能在本联赛首发的同胞，避免开局只能在替补席等待', () => {
  const w = generateWorld(testOptions({ seed: 1 }), TEST_NOW)
  const p = w.players[w.office!.rival!.id]
  expect(w.clubs[p.clubId].leagueId).toBe(w.clubs[w.clubId].leagueId)
  expect(selectLineup(w.clubs[p.clubId], w.players).map(x => x.id)).toContain(p.id)
})
