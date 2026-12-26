import { expect, it } from 'vitest'
import { assertWorld } from '../../src/domain/schema/save.schema'
import { foreignOffers, signAbroad } from '../../src/engine'
import { createLeaguesAndClubs } from '../../src/world'
import { readyWorld } from '../fixtures/matchday'

it('禁止在背景名单注册玩家、伪造球员或重复注册', () => {
  const w = readyWorld(42)
  const old = w.clubId
  const o = foreignOffers(w)[0]
  signAbroad(w, o.id, createLeaguesAndClubs(w.seed, o.clubId))
  const ids = w.departed!.ENG.clubs[old].squadIds
  for (const id of [w.playerId, 'player:club:ENG:1:01:99', ids[1]]) {
    ids[0] = id
    expect(() => assertWorld(w)).toThrow()
  }
})