import { beforeEach, expect, it } from 'vitest'
import { foreignOffers } from '../../src/store'
import { useGameStore } from '../../src/store/gameStore'
import { loadWorld } from '../../src/db'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'

beforeEach(clearStore)

it('生涯选择成功即落盘，失败不成交', async () => {
  useGameStore.setState({ world: readyWorld(), saveId: 'office' })
  const game = useGameStore.getState()
  expect(await game.actOnCareer({ type: 'sponsor' })).toBe(true)
  expect(await game.actOnCareer({ type: 'sponsor' })).toBe(false)
  expect((await loadWorld('office'))?.finance.sponsorships[0]).toBeDefined()
})

it('回归: 开季首日跨国签约按需展开目标联赛，保留生涯与家庭关系', async () => {
  const w = readyWorld()
  const family = Object.values(w.relationships).find(r => r.role === 'family')!
  family.trust = 83
  const old = structuredClone(w.players[w.playerId])
  useGameStore.setState({ world: w, saveId: 'abroad' })
  const offer = foreignOffers(w)[0]
  expect(offer).toBeDefined()
  expect(await useGameStore.getState().actOnCareer({ type: 'abroad', id: offer.id })).toBe(true)
  const loaded = (await loadWorld('abroad'))!
  expect(loaded.clubId).toBe(offer.clubId)
  expect(loaded.clubs[loaded.clubId].countryCode).not.toBe('ENG')
  expect(loaded.players[w.playerId].attributes).toEqual(old.attributes)
  expect(loaded.relationships[family.id].trust).toBe(83)
  expect(loaded.players[w.playerId].seasonStats.clubId).toBe(offer.clubId)
  expect(Object.keys(loaded.clubs)).toHaveLength(40)
  expect(Object.keys(loaded.fixtures)).toHaveLength(760)
  expect(foreignOffers(loaded)).toEqual([])
  const team = Object.values(loaded.relationships).filter(r => r.role === 'teammate')
  expect(team.every(r => loaded.clubs[loaded.clubId].squadIds.includes(r.id.slice('rel:teammate:'.length)))).toBe(true)
  w.day = 2
  expect(foreignOffers(w)).toContainEqual(offer)
  w.week = 5
  expect(foreignOffers(w)).toEqual([])
})

it('跨国租借落盘，母国球员不能被重复注册到暂存名单', async () => {
  const w = readyWorld(42)
  const offer = foreignOffers(w)[0]
  useGameStore.setState({ world: w, saveId: 'foreign-loan' })
  const act = useGameStore.getState().actOnCareer
  expect(await act({ type: 'abroad', id: offer.loanId })).toBe(true)
  const saved = (await loadWorld('foreign-loan'))!
  expect(saved.clubId).toBe(offer.clubId)
  expect(saved.loanHome!.clubs[w.clubId].squadIds).not.toContain(w.playerId)
  expect(await act({ type: 'recall' })).toBe(true)
  expect((await loadWorld('foreign-loan'))!.clubId).toBe(w.clubId)
})

it('跨国转会使用固定世界种子，落盘保留原队收到的转会款', async () => {
  const w = readyWorld(1)
  const old = w.clubs[w.clubId]
  const o = foreignOffers(w)[0]
  useGameStore.setState({ world: w, saveId: 'stable-market' })
  expect(await useGameStore.getState().actOnCareer({ type: 'abroad', id: o.id })).toBe(true)
  const saved = (await loadWorld('stable-market'))!
  expect(saved.departed?.ENG.clubs[old.id].budget).toBe(old.budget + o.fee)
  expect(saved.departed?.ENG.clubs[old.id].squadIds).not.toContain(w.playerId)
})
