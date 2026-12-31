import { expect, it } from 'vitest'
import { academyTrial, controlWindow, overall, touchTarget, type KeyMoment } from '../../src/domain'
import { controlCredit, rewardControl, trainingCycle } from '../../src/engine/breakthrough'
import { playDay } from '../../src/engine'
import { generateWorld } from '../../src/world'
import { previewUserStart } from '../../src/world/userDraft'
import { TEST_NOW, starterOptions, testOptions } from '../fixtures/career'

it('17 岁未点买起点在 50 至 60，涵盖四条线和极端种子', () => {
  for (const position of ['GK', 'CB', 'CM', 'ST'] as const) {
    for (let seed = 1; seed <= 200; seed++) {
      const { overall: score } = previewUserStart(testOptions({ seed, position }))
      expect(score).toBeGreaterThanOrEqual(50)
      expect(score).toBeLessThanOrEqual(60)
    }
  }
})

it('取整边界的浮点误差不能使修正后的门将跌出起点范围', () => {
  expect(previewUserStart(testOptions({ position: 'GK', seed: 4731 })).overall).toBe(50)
})

it('高起点中场修正后预览和实际建档均不超过 60', () => {
  const options = testOptions({ position: 'CM', seed: 8653 })
  const w = generateWorld(options, TEST_NOW)
  expect(previewUserStart(options).overall).toBe(60)
  expect(overall(w.players[w.playerId])).toBe(60)
})

function played(): KeyMoment {
  const m = academyTrial(0, 'vision', false)
  const id = 'seq:1:combine'
  const { x, y } = touchTarget(m, id)
  const { power, timing, curve } = controlWindow(m, id)
  m.sequence = [id + '@' + [x, y, power, timing, curve].join(',') + '!']
  m.outcome = { success: true, optionId: id, textZh: '', coachDelta: 0, ratingDelta: 0, moraleDelta: 0,
    goal: false, assist: false }
  return m
}

it('精准操作优于擦边，重复步骤不叠加，失败和自动操作不领奖', () => {
  const m = played()
  const precise = controlCredit(m)
  m.sequence!.push(...m.sequence!)
  expect(controlCredit(m)).toBe(precise)
  m.sequence = ['seq:1:combine@0,0,0,0,0!']
  expect(controlCredit(m)).toBeLessThan(precise)
  m.sequence = ['seq:1:combine']
  expect(controlCredit(m)).toBe(0)
  const lost = played()
  lost.outcome!.success = false
  expect(controlCredit(lost)).toBe(0)
})

it('赛后归档后重放不能再次发放成长', () => {
  const w = generateWorld(starterOptions(), TEST_NOW)
  for (let i = 0; i < 80 && !w.lastMatch?.userPlayed; i++) playDay(w, { autoResolve: true })
  const m = w.lastMatch!
  expect(m.userPlayed).toBe(true)
  m.keyMoments = [played()]
  const p = w.players[w.playerId]
  const before = overall(p)
  rewardControl(w, m)
  expect(overall(p)).toBe(before)
})

it('伤病期不发集训收益，复训时落后的成年球员能加快追赶', () => {
  const w = generateWorld(testOptions(), TEST_NOW)
  w.week = 4
  const adult = structuredClone(w)
  const p = adult.players[adult.playerId]
  p.age = 21
  p.injury = { kind: '拉伤', daysLeft: 7, severity: 1 }
  const before = overall(p)
  trainingCycle(adult)
  expect(overall(p)).toBe(before)
  p.injury = null
  trainingCycle(w)
  trainingCycle(adult)
  expect(overall(p)).toBeGreaterThan(overall(w.players[w.playerId]))
})

it('高属性接近上限时放缓，不提前封顶', () => {
  const w = generateWorld(starterOptions(), TEST_NOW)
  w.week = 4
  const p = w.players[w.playerId]
  p.attributes.technique = 95.9
  trainingCycle(w)
  expect(p.attributes.technique).toBeGreaterThan(95.9)
  expect(p.attributes.technique).toBeLessThan(96)
})
