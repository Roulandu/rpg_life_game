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

import { sequenceView, touchTarget } from '../../src/domain'

it('回归: 合围时机正确但对抗失败，不能写成补位慢', () => {
  const m = academyTrial(0, 'shield', true)
  m.plan = 'link'
  m.roll = 0.999
  const id = 'seq:1:link'
  const t = touchTarget(m, id)
  const w = controlWindow(m, id)
  m.sequence = [id + '@' + [t.x,t.y,w.power,w.timing,w.curve].join(',')]
  const line = sequenceView(m)!.history[0]
  expect(line).toContain('时机合适')
  expect(line).not.toContain('补位慢')
  expect(line).toContain('变向')
})

it('正式防守读对方向并踩准窗口就能拦下，选错方向不会靠掷骰成功', () => {
  const m = academyTrial(0, 'shield', true)
  m.id = 'km:defense:fixture:2'
  m.duel!.field!.role = 'GK'
  m.kind = 'save'
  const id = 'seq:1:block'
  const t = touchTarget(m, id)
  const w = controlWindow(m, id)
  const x = t.x < 50 ? 30 : 70
  m.roll = 0.9999
  m.sequence = [id + '@' + x + ',57,65,' + w.timing + ',50']
  expect(sequenceView(m)?.last?.success).toBe(true)
  m.roll = 0
  m.sequence = [id + '@' + (100 - x) + ',57,65,' + w.timing + ',50']
  expect(sequenceView(m)?.last?.success).toBe(false)
  m.sequence = [id + '@' + x + ',57,65,100,50']
  expect(sequenceView(m)?.last?.success).toBe(false)
})


it('新点球要等门将倒地再挑中路，原地等球、踢偏和力度不足各有原因', () => {
  const { m } = attempt()
  m.id = 'km:read:penalty:2:76'
  const kick = (x: number, power: number, beat: number) => aimedOption(m, 'panenka@' + [x,16,power,beat,50].join(','))
  expect(kick(50, 52, 5)?.successChance).toBe(0)
  expect(kick(50, 52, 5)?.labelZh).toContain('没动')
  expect(kick(50, 52, 82)?.successChance).toBe(1)
  expect(kick(50, 52, 82)?.labelZh).toContain('中路')
  expect(kick(50, 13, 82)?.labelZh).toContain('力度')
  expect(kick(22, 52, 82)?.labelZh).toContain('门框')
})

it('同一时刻球门两侧风险不同，瞄准空侧得分，球打向扑救侧被拦', () => {
  const { m, o } = attempt()
  m.id = 'km:read:penalty:2:80'
  o.id = 'placed'
  const shots = [39, 61].map(x => aimedOption(m, 'placed@' + x + ',16,75,84,50')!)
  expect(shots.map(x => x.successChance).sort()).toEqual([0, 1])
  expect(shots.find(x => !x.successChance)?.labelZh).toContain('扑')
})



it('看到门将横移之前盲点同一个角，平推会被站稳的门将扑住', () => {
  const { m, o } = attempt()
  m.id = 'km:read:penalty:3:74'
  o.id = 'placed'
  expect(aimedOption(m, 'placed@39,16,75,1,50')?.labelZh).toContain('重心未动')
  expect(aimedOption(m, 'placed@61,16,75,1,50')?.successChance).toBe(0)
})
