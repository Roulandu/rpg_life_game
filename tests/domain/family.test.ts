import { expect, it } from 'vitest'
import { familyOptions } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

it('青少年可陪伴家人，成年后可主动启用感情，退役保留家庭选择', () => {
  const w = readyWorld()
  w.players[w.playerId].age = 17
  expect(familyOptions(w)).toEqual(['visit'])
  w.players[w.playerId].age = 18
  expect(familyOptions(w)).toContain('enable')
  w.retired = true
  expect(familyOptions(w)).toEqual(['home', 'community'])
})
