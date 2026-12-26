import { beforeEach, expect, it } from 'vitest'
import { foreignOffers, useGameStore } from '../../src/store'
import { loadWorld } from '../../src/db'
import { clearStore } from '../fixtures/storeHarness'
import { readyWorld } from '../fixtures/matchday'

beforeEach(clearStore)

it('生涯选择成功即落盘，失败不成交', async () => {
  useGameStore.setState({ world: readyWorld(), saveId: 'office' })
  const game = useGameStore.getState()
  expect(await game.actOnCareer({ type: 'sponsor' })).toBe(true)
  expect(await game.actOnCareer({ type: 'sponsor' })).toBe(false)
  expect((await loadWorld('office'))?.office?.sponsor).toBeDefined()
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
