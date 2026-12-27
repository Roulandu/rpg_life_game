import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV59 } from '../fixtures/saveV59'

it('v59 无虚构告别赛，进行中迁移无损，拒绝无宿敌单挑、重复和虚构人物', () => {
  const w = importWorld(exportWorld(saveV59()))
  expect(w.office!.farewells).toEqual([])
  w.retired = true
  careerAction(w, { type: 'farewell', host: w.playerId, guests: [] })
  const game = structuredClone(w.office!.farewells![0])
  careerSteps.find(s => s.from === 60)!.run(w)
  expect(importWorld(exportWorld(w)).office!.farewells).toEqual([game])
  w.office!.farewells = [{ ...game, choices: ['duel'] }]
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.office!.farewells = [game, game]
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.office!.farewells = [{ ...game, host: { ...game.host, id: 'fake' } }]
  expect(() => importWorld(exportWorld(w))).toThrow()
  delete w.office!.farewells
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('核验宿敌和搭档的真实身份、姓名、重复邀请与日期，途中恢复单挑记录', () => {
  const w = importWorld(exportWorld(saveV59()))
  const mate = w.clubs[w.clubId].squadIds.map(id => w.players[id]).find(p => !p.isUser && p.position !== 'GK')!
  careerAction(w, { type: 'partner', id: mate.id })
  w.retired = true
  const host = w.playerId
  const guests = [mate.id, w.office!.rival!.id]
  expect(careerAction(w, { type: 'farewell', host, guests })).toBeTruthy()
  expect(careerAction(w, { type: 'exhibition', host, step: 0, id: 'duel' })).toBeTruthy()
  const g = structuredClone(w.office!.farewells![0])
  expect(importWorld(exportWorld(w)).office!.farewells).toEqual([g])
  const [rival, pair] = g.guests
  for (const invalid of [
    [rival, rival], [rival, { ...pair, name: '冒名' }],
    [rival, { ...pair, role: '宿敌' as const }], [{ ...rival, role: '搭档' as const }], [g.host],
  ]) {
    w.office!.farewells = [{ ...g, guests: invalid }]
    expect(() => importWorld(exportWorld(w))).toThrow()
  }
  w.office!.farewells = [{ ...g, week: w.week + 1 }]
  expect(() => importWorld(exportWorld(w))).toThrow()
})
