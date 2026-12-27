import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { advanceWeek } from '../../src/engine/turn'
import { careerAction } from '../../src/engine'
import { PLAN } from '../fixtures/matchday'
import { saveV48 } from '../fixtures/saveV48'

it('v48 幂等升级，拒绝伪造候选、重复藏品和未来记录', () => {
  const old = importWorld(exportWorld(saveV48()))
  expect(old.office!.souvenirs).toEqual({ shirts: [] })
  const w = advanceWeek(old, PLAN).world
  const s = w.office!.souvenirs!
  const { options, game } = s.offer!
  const id = options[0].id
  options[0].id = 'unknown'
  expect(() => importWorld(exportWorld(w))).toThrow()
  options[0].id = id
  careerAction(w, { type: 'swapShirt', game: game.id, id })
  careerSteps.find(step => step.from === 49)!.run(w)
  expect(importWorld(exportWorld(w)).office!.souvenirs!.shirts).toHaveLength(1)
  s.shirts.push(s.shirts[0])
  expect(() => importWorld(exportWorld(w))).toThrow()
  s.shirts.pop()
  s.shirts[0].game.season++
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('旧档赛报没有出场名单时，不继承无法验证的交换机会', () => {
  const w = advanceWeek(importWorld(exportWorld(saveV48())), PLAN).world
  expect(w.office!.souvenirs!.offer).toBeTruthy()
  w.version = 48
  delete w.lastMatch!.lineups
  expect(importWorld(exportWorld(w)).office!.souvenirs!.offer).toBeUndefined()
})
