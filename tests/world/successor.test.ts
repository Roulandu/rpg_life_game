import { expect, it } from 'vitest'
import { createSuccessor } from '../../src/world/successor'
import { exportWorld, importWorld } from '../../src/db'
import { parent, retire, heir } from '../fixtures/saveV60'
import { TEST_NOW } from '../fixtures/career'
import { readyWorld } from '../fixtures/matchday'

it('连续两次同名建档延续世界、学籍与封号，清空个人履历、金钱和关系', () => {
  const w = parent()
  const snapshot = structuredClone(w)
  const next = createSuccessor(w, heir, TEST_NOW)
  expect(w).toEqual(snapshot)
  expect(next).toEqual(createSuccessor(w, heir, TEST_NOW))
  expect(next.fixtures).toEqual(w.fixtures)
  expect(next.leagues).toEqual(w.leagues)
  expect(next.clubs[w.clubId].budget).toEqual(w.clubs[w.clubId].budget)
  expect(next.players[w.playerId]).toBeUndefined()
  expect(next.players[next.playerId]).toMatchObject({ age: 16, birthYear: w.season - 16, history: [], position: 'ST' })
  expect(next.seasonSummaries).toEqual([])
  expect(next.office?.gift).toBeDefined()
  expect(next.finance.balance).not.toBe(w.finance.balance)
  expect(next.relationships).not.toEqual(w.relationships)
  expect(next.office).not.toHaveProperty('foundation')
  expect(next.office!.heritage!.ancestors[0].school).toBe(true)
  expect(next.office!.wall![0].number).toBeTruthy()
  expect(Object.values(next.office!.shirts!.byId)).not.toContain(next.office!.wall![0].number)
  const second = retire(importWorld(exportWorld(next)))
  const third = importWorld(exportWorld(createSuccessor(second, { ...heir, clubId: 'club:ENG:1:02' }, TEST_NOW)))
  expect(new Set([w.playerId, next.playerId, third.playerId]).size).toBe(3)
  expect(third.office!.heritage!.ancestors.map(a => a.id)).toEqual([w.playerId, next.playerId])
  expect(third.office!.heritage!.ancestors.find(a => a.school)?.id).toBe(w.playerId)
  expect(third.office!.wall).toEqual(w.office!.wall)
  expect(third.clubId).toBe('club:ENG:1:02')
})

it('在役、非法姓名与选项、没有导师的青训路线均拒绝，普通试训可用', () => {
  expect(() => createSuccessor(readyWorld(), heir, TEST_NOW)).toThrow()
  const w = retire()
  expect(() => createSuccessor(w, heir, TEST_NOW)).toThrow('导师')
  for (const change of [{ name: ' ' }, { name: 'a'.repeat(81) }, { nationality: '-' }, { position: 'bad' },
    { clubId: 'constructor' }, { origin: 'bad' }, { archetype: 'bad' }]) {
    const spec = { ...heir, origin: 'trial', ...change } as Parameters<typeof createSuccessor>[1]
    expect(() => createSuccessor(w, spec, TEST_NOW)).toThrow()
  }
  expect(createSuccessor(w, { ...heir, origin: 'trial' }, TEST_NOW).retired).toBeFalsy()
})
