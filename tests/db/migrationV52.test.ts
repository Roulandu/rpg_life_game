import { expect, it } from 'vitest'
import { exportWorld, importWorld } from '../../src/db'
import { careerSteps } from '../../src/db/migrateCareer'
import { playDay } from '../../src/engine'
import { saveV51, worldYear } from '../fixtures/saveV51'

it('v51 不虚构既往赛事，赛果往返，拒绝重复分组、跨轮冒名和错误胜者', () => {
  expect(importWorld(exportWorld(saveV51())).office!.worldCups).toEqual([])
  const w = worldYear()
  w.week = 36
  playDay(w, { autoResolve: true })
  careerSteps.find(s => s.from === 52)!.run(w)
  const cups = w.office!.worldCups!
  expect(importWorld(exportWorld(w)).office!.worldCups).toHaveLength(1)
  const cup = structuredClone(cups[0])
  function reject() {
    expect(() => importWorld(exportWorld(w))).toThrow()
    cups[0] = structuredClone(cup)
  }
  cups[0].groups[0][1] = cup.groups[0][0]
  reject()
  cups[0].games[30].home = cup.games[30].away
  reject()
  cups[0].games[36].winner = '???'
  reject()
  cups[0].games[0].score = undefined
  reject()
  delete w.office!.worldCups
  expect(() => importWorld(exportWorld(w))).toThrow()
})
