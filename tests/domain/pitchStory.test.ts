import { expect, it } from 'vitest'
import { academyTrial, aimedOption, controlWindow, strikeFamily, type KeyMoment, type MatchReport } from '../../src/domain'
import { validSequences } from '../../src/domain/schema/sequenceIntegrity'

function attempt() {
  const m: KeyMoment = { ...academyTrial(1, 'ice', false), kind: 'penalty', roll: 0.2 }
  delete m.sequence
  const o = { ...m.options[0], id: 'panenka', labelZh: '勺子点球', goalOnSuccess: true, successChance: 0.8 }
  m.options = [o]
  return { m, o, report: { keyMoments: [m] } as MatchReport }
}

it('勺子点球射偏不得冒充帽子戏法，验档重算坐标和进球归属', () => {
  const { m, report } = attempt()
  const input = 'panenka@92,0'
  expect(aimedOption(m, input)?.successChance).toBe(0)
  m.outcome = { optionId: input, success: false, goal: false, assist: false, textZh: '偏出',
    ratingDelta: 0, moraleDelta: 0, coachDelta: 0 }
  expect(validSequences(report)).toBe(true)
  m.outcome.goal = true
  expect(validSequences(report)).toBe(false)
  m.outcome.optionId = 'panenka@39,18'
  m.outcome.success = true
  expect(validSequences(report)).toBe(true)
  m.outcome.optionId = 'panenka@39,18!'
  expect(validSequences(report)).toBe(false)
  m.outcome.optionId = 'panenka@104,18'
  expect(validSequences(report)).toBe(false)
  Object.assign(m, { plan: 'missing' })
  expect(validSequences(report)).toBe(false)
})

it('出球、封堵和带球使用各自的触球窗口', () => {
  const { m, o } = attempt()
  o.goalOnSuccess = false
  m.kind = 'throughBall'
  expect(strikeFamily(m, o)).toBe('dribble')
  m.kind = 'clearance'
  expect(strikeFamily(m, o)).toBe('block')
  m.kind = 'freeKick'
  expect(strikeFamily(m, o)).toBe('combine')
})

it('击球参数达标仍可能被截，力度反馈不提前宣称穿过防线', () => {
  const { m } = attempt()
  const w = controlWindow(m, 'kick:1:shoot')
  const o = aimedOption(m, 'panenka@39,18,' + [w.power, w.timing, w.curve].join(','))
  expect(o?.labelZh).not.toContain('绕开防线')
})
it('守门员方向和出击早晚分别提示，复盘能区分偏离与过早', () => {
  const m = academyTrial(1, 'shield', true)
  m.duel!.field!.role = 'GK'
  const id = m.options[0].id
  const input = aimedOption(m, id + '@30,57,65,0,50')!
  expect(input.labelZh).toMatch(/方向|选边/)
  expect(input.labelZh).toContain('过早')
  expect(aimedOption(m, id + '@70,57,65,100,50')?.labelZh).toContain('过晚')
})
