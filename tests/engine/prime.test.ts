import { expect, it } from 'vitest'
import { careerAction, endSeason, playDay } from '../../src/engine'
import { exportWorld, importWorld } from '../../src/db'
import { readyWorld } from '../fixtures/matchday'
import { signatureBonus } from '../../src/engine/signature'
import { primePaths, signatureStage, moveById } from '../../src/domain'

it('一人一城要实战兑现，同季换目标和重载均不可刷', () => {
  const w = readyWorld()
  const claim = { type: 'prime', route: 'home' } as const
  expect(careerAction(w, claim)).toBeNull()
  for (let i = 0; i < 220; i++) {
    w.weekPlan = { ...w.weekPlan, training: w.players[w.playerId].fitness < 60 ? 'recovery' : 'technical' }
    playDay(w, { autoResolve: true })
  }
  expect(primePaths(w).find(r => r.id === 'home')?.done).toBe(true)
  const p = w.players[w.playerId]
  const exp = p.exp
  expect(careerAction(w, claim)).toContain('一人一城')
  expect(p.exp).toBe(exp + 12)
  const saved = importWorld(exportWorld(w))
  expect(careerAction(saved, claim)).toBeNull()
  expect(careerAction(saved, { ...claim, route: 'core' })).toBeNull()
})

it('招牌实战进化受世界级、成功次数和授徒约束', () => {
  const w = readyWorld()
  const p = w.players[w.playerId]
  const first = 'mv_rainbow'
  const second = 'mv_chip_over_keeper'
  p.moves = [first, second].map(moveId => ({ moveId, level: 1, progress: 0 }))
  careerAction(w, { type: 'designSignature', name: '星河倒挂', first, second })
  const d = w.office!.signature!.design!
  const [kind, option] = moveById(first)!.targets[0].split(':')
  const bonus = () => signatureBonus(p, d, kind as Parameters<typeof signatureBonus>[2], option)[0].delta
  expect(signatureStage(p, d)).toBe(0)
  d.successes = 40
  expect(bonus()).toBe(0.02)
  d.students.push({ id: 'p', name: '队友', club: w.clubId, season: w.season, week: 1 })
  expect(bonus()).toBe(0.03)
})

it('已完成老将转型的当季减轻衰退，不阻止次季正常衰退', () => {
  const w = readyWorld()
  const p = w.players[w.playerId]
  p.age = 34
  p.birthYear = w.season - p.age
  const before = p.attributes.pace
  w.office!.retraining!.changes.push({ season: w.season, week: 1, from: 'AM', to: 'CM', veteran: true })
  expect(careerAction(w, { type: 'prime', route: 'mentor' })).toContain('晚年转型')
  endSeason(w)
  expect(before - p.attributes.pace).toBeCloseTo(1.5)
  endSeason(w)
  expect(before - p.attributes.pace).toBeCloseTo(3.5)
})
