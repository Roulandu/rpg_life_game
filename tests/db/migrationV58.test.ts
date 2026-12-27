import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { careerAction } from '../../src/engine'
import { saveV57 } from '../fixtures/saveV57'

it('v57 从最早履历确定母队，不虚构捐款，幂等升级并拒绝异常支出', () => {
  const old = saveV57()
  const club = Object.values(old.clubs).find(c => c.id !== old.clubId)!
  old.players[old.playerId].history.push({ season: old.season - 1, clubId: club.id, clubName: club.nameZh,
    tier: 2, age: 16, appearances: 1, goals: 0, assists: 0, averageRating: 6 })
  const w = importWorld(exportWorld(old))
  expect(w.office!.foundation).toMatchObject({ home: club.id, spent: 0, graduates: [] })
  w.finance.balance = 350000
  careerAction(w, { type: 'fund', id: 'pitch' })
  const d = structuredClone(w.office!.foundation!)
  careerSteps.find(s => s.from === 58)!.run(w)
  expect(importWorld(exportWorld(w)).office!.foundation).toEqual(d)
  w.office!.foundation!.spent++
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.office!.foundation = { ...d, recent: [] }
  expect(() => importWorld(exportWorld(w))).toThrow()
  delete w.office!.foundation
  expect(() => importWorld(exportWorld(w))).toThrow()
})
