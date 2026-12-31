import { expect, it } from 'vitest'
import { academyTrial, controlWindow, manualChoice, sequenceView, touchTarget, type KeyMoment } from '../../src/domain'
import { advanceSequence, findAction } from '../../src/engine/sequence'
import { playToKeyMoments } from '../fixtures/matchday'

function opening(): KeyMoment {
  const m = academyTrial(4,'shield',true)
  m.kind = 'save'
  m.id = 'km:defense:close:retry:lanes:1'
  m.duel!.field!.role = 'GK'
  m.sequence = []
  m.roll = .99
  return m
}

it('门将先扑救再传丢也要给对手记一次射正，传球不重复计数', () => {
  const { report } = playToKeyMoments()
  const m = opening()
  const id = 'seq:1:block'
  const x = touchTarget(m,id).x
  const w = controlWindow(m,id)
  const before = report.stats!.away.shotsOnTarget
  advanceSequence(report,m,findAction(m,id+'@'+x+',57,65,'+w.timing+',50')!,'home')
  expect(report.stats!.away.shotsOnTarget).toBe(before + 1)
  advanceSequence(report,m,findAction(m,'seq:2:launch@50,42,58,95,50')!,'home')
  expect(sequenceView(m)?.last?.success).toBe(false)
  expect(report.stats!.away.shotsOnTarget).toBe(before + 1)
})

it('两侧跑位中恰有一条能穿透，另一条被明确拦下，结果不受掷骰干扰', () => {
  const m = opening()
  const id = 'seq:2:launch'
  const options = [24,76].map(x => manualChoice(m,{...m.options[0],id},id+'@'+x+',42,58,100,50',false)!)
  expect(options.map(o=>o.successChance).sort()).toEqual([0,1])
  expect(options.find(o=>o.successChance===0)?.labelZh).toMatch(/封住/)
  expect(options.find(o=>o.successChance===1)?.labelZh).toMatch(/空当/)
})

it('主动解围精准落点生效，偏到相反一侧无法凭掷骰过关', () => {
  const m = opening()
  m.kind = 'clearance'
  m.id = 'km:lanes:2'
  const id = 'seq:1:anticipate'
  const t = touchTarget(m,id)
  const act = (x:number) => manualChoice(m,{...m.options[0],id},id+'@'+x+','+t.y+',65,55,50',false)
  expect(act(t.x)?.successChance).toBe(1)
  expect(act(100-t.x)?.successChance).toBe(0)
})

it('争顶由起跳时机与落点共同决定，过早起跳不能顶进', () => {
  const m = opening()
  m.kind = 'headerDuel'
  m.id = 'km:air:attack:km:lanes:9'
  const id = 'seq:1:shoot'
  const t = touchTarget(m,id)
  const act = (beat:number) => manualChoice(m,{...m.options[0],id},id+'@'+t.x+','+t.y+',78,'+beat+',50',false)
  expect(act(0)?.successChance).toBe(0)
  expect(act(controlWindow(m,id).timing)?.successChance).toBe(1)
})
