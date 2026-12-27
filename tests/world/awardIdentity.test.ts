import { expect, it } from 'vitest'
import { nations, squadIdentities } from '../../src/domain'
import { createLeaguesAndClubs } from '../../src/world'

it('十五国背景提名与实际生成球员逐人同名、同号、同位置', () => {
  for (const { code } of nations) {
    const club = 'club:' + code + ':1:01'
    const actual = createLeaguesAndClubs(17, club)
    const list = squadIdentities(17, club)
    expect(list).toHaveLength(23)
    for (const p of list) expect(actual.players[p.id]).toMatchObject(p)
  }
})
