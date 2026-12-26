import { expect, it } from 'vitest'
import { clubSummary, scoutClub } from '../../src/store/scoutClub'
import { foreignOffers, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

it('只展开申请的球队，报价阵容与实际转会后相符', () => {
  const w = readyWorld(1)
  const offer = foreignOffers(w)[0]
  const before = JSON.stringify(w)
  const summary = clubSummary(w, offer.clubId)!
  expect(summary.squadStatus).toBe('metadata')
  expect(new TextEncoder().encode(JSON.stringify(summary)).length).toBeLessThan(200)
  const team = scoutClub(w, offer.clubId)!
  expect(team.squadStatus).toBe('materialized')
  expect(team.squad).toHaveLength(23)
  expect(scoutClub(w, 'club:XXX:1:01')).toBeNull()
  expect(JSON.stringify(w)).toBe(before)
  expect(signAbroad(w, offer.id, createLeaguesAndClubs(w.seed, offer.clubId))).toBeTruthy()
  expect(clubSummary(w, offer.clubId)?.squadStatus).toBe('materialized')
  expect(scoutClub(w, offer.clubId)?.squad.filter(p => p.id !== w.playerId)).toEqual(team.squad)
})

it('查看已离开国家时恢复真实队友和青训补位，档案仍可供签约使用', () => {
  const w = readyWorld(1)
  const old = w.clubId
  const o = foreignOffers(w)[0]
  const mate = w.clubs[old].squadIds.find(id => id !== w.playerId)!
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  const archive = w.departed!.ENG
  expect(scoutClub(w, old)!.squad.map(p => p.id)).toEqual(archive.clubs[old].squadIds)
  archive.contracts[mate][0] = w.season - 40
  w.season++
  const before = JSON.stringify(w)
  const preview = scoutClub(w, old)!
  expect(preview.squad.some(p => p.id === mate)).toBe(false)
  expect(preview.squad.some(p => p.id.startsWith('academy:'))).toBe(true)
  expect(scoutClub(w, old)).toEqual(preview)
  expect(JSON.stringify(w)).toBe(before)
})

it('跨国租借期间按母国快照查队，不把租出球员计入母队', () => {
  const w = readyWorld(1)
  const old = w.clubId
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.loanId, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(clubSummary(w, old)?.squadStatus).toBe('materialized')
  expect(scoutClub(w, old)?.squad.map(p => p.id)).toEqual(w.loanHome!.clubs[old].squadIds)
  expect(scoutClub(w, old)?.squad.some(p => p.id === w.playerId)).toBe(false)
})
it('查队保留旧档中的名称，未加载的同一身份可使用新版名称', () => {
  const w = readyWorld(1)
  const id = 'club:ENG:2:02'
  w.clubs[id].nameZh = '原存档队名'
  expect(scoutClub(w, id)?.name).toBe('原存档队名')
  const o = foreignOffers(w)[0]
  expect(signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))).toBeTruthy()
  expect(clubSummary(w, id)?.name).toBe('曼彻斯特织工')
})
