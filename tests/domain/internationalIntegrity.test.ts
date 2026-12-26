import { expect, it } from 'vitest'
import { worldSchema } from '../../src/domain/schema/save.schema'
import { foreignDivision } from '../../src/domain/international'
import { playDay } from '../../src/engine'
import { readyWorld } from '../fixtures/matchday'

it('海外赛制拒绝混入其他国家的球队、重复注册及错误冠军', () => {
  const w = readyWorld()
  const top = foreignDivision('ESP').map(t => t.id)
  const lower = foreignDivision('ESP', 2).map(t => t.id)
  const record = { top, lower, champion: top[0], scores: {} }
  w.international!.pyramid!.ESP = record
  expect(worldSchema.safeParse(w).success).toBe(true)
  record.champion = w.clubId
  expect(worldSchema.safeParse(w).success).toBe(false)
  record.champion = top[0]
  lower[0] = top[0]
  expect(worldSchema.safeParse(w).success).toBe(false)
  lower[0] = w.clubId
  expect(worldSchema.safeParse(w).success).toBe(false)
})

it('拒绝国际比赛现场丢失的客队、假名单或错误赛程', () => {
  const w = readyWorld()
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: false })
  expect(worldSchema.safeParse(w).success).toBe(true)
  const broken = structuredClone(w)
  delete broken.clubs[broken.international!.live!.opponent.id]
  expect(worldSchema.safeParse(broken).success).toBe(false)
  const live = w.international!.live!
  const first = live.squad![0]
  live.squad![0] = 'missing'
  expect(worldSchema.safeParse(w).success).toBe(false)
  live.squad![0] = first
  w.fixtures[live.fixtureId].day = 4
  expect(worldSchema.safeParse(w).success).toBe(false)
})

it('不允许把其他球队未征召的球员插入国家队名单，也不能重复注册', () => {
  const w = readyWorld()
  w.week = 6
  w.day = 3
  playDay(w, { autoResolve: false })
  const squad = w.international!.live!.squad!
  squad[0] = squad[1]
  expect(worldSchema.safeParse(w).success).toBe(false)
  squad[0] = w.clubs[w.clubId].squadIds[0]
  expect(worldSchema.safeParse(w).success).toBe(false)
})
