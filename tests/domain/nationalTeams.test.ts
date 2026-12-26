import { expect, it } from 'vitest'
import { internationalWeeks, nationalRules, nationalTierFor } from '../../src/domain'
import { assertWorld } from '../../src/domain/schema/save.schema'
import { playDay } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('梯队年龄连续且赛事与窗口可用', () => {
  expect([14, 17, 18, 19, 20, 21, 22, 39].map(nationalTierFor)).toEqual([
    'U17', 'U17', 'U19', 'U19', 'U21', 'U21', '成年队', '成年队',
  ])
  expect(internationalWeeks).toEqual([6, 12, 23, 32])
  expect(nationalRules.U19.event).toContain('青年')
  expect(nationalRules.成年队.threshold).toBeGreaterThan(nationalRules.U19.threshold)
})

it('梯队保存拒绝重复身份和越龄，国家队名单不能混入俱乐部球员', () => {
  const w = readyWorld(42)
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: false })
  const pool = w.international!.pool!
  const original = structuredClone(pool.players[0])
  pool.players[0].age = 25
  expect(() => assertWorld(w)).toThrow()
  pool.players[0] = pool.players[1]
  expect(() => assertWorld(w)).toThrow()
  pool.players[0] = original
  w.international!.live!.squad![0] = w.clubs[w.clubId].squadIds[0]
  expect(() => assertWorld(w)).toThrow()
})
it('人才池须能排出完整门将和外场阵容', () => {
  const w = readyWorld(42)
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: true })
  for (const row of w.international!.pool!.players) row.position = 'CM'
  expect(() => assertWorld(w)).toThrow()
})
