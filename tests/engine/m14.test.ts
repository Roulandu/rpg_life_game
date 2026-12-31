import { expect, it } from 'vitest'
import { sequenceView, touchTarget, type KeyMoment } from '../../src/domain'
import { resolveKeyMoment } from '../../src/engine/keyMoments'
import { exportWorld, importWorld } from '../../src/db'
import { playToKeyMoments } from '../fixtures/matchday'

function input(m: KeyMoment, key: string) {
  const id = 'seq:' + (m.sequence!.length + 1) + ':' + key
  const p = touchTarget(m, id)
  return id + '@' + p.x + ',' + p.y + ',75,50,50'
}

it('开场能远射、直塞，带球后蓄力时机入档，越界和抢开觉醒被拒绝', () => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  expect(sequenceView(m)!.options.map(o => o.id)).toEqual(expect.arrayContaining(['seq:1:long', 'seq:1:split']))
  const strike = input(m, 'dribble')
  expect(resolveKeyMoment(world, m.id, strike + '!')).toBeNull()
  expect(resolveKeyMoment(world, m.id, strike + '1')).toBeNull()
  expect(resolveKeyMoment(world, m.id, strike)).toBe(report)
  expect(sequenceView(m)?.history[0]).toContain('时机')
  expect(importWorld(exportWorld(world)).lastMatch).toEqual(report)
})

it('精准后保留斗志，跨段完成两步觉醒才扣一次体能，重载不能续杯', () => {
  const { world, report } = playToKeyMoments()
  const [m, n] = report.keyMoments!.filter(item => item.sequence)
  m.roll = 0
  const p = world.players[world.playerId]
  const before = p.fitness
  expect(resolveKeyMoment(world, m.id, input(m, 'dribble'))).toBe(report)
  expect(resolveKeyMoment(world, m.id, input(m, 'shoot') + '!')).toBe(report)
  expect(p.fitness).toBe(before)
  const next = m.outcome ? n : m
  const copy = importWorld(exportWorld(world))
  const pending = copy.lastMatch!.keyMoments!.find(item => item.id === next.id)!
  const view = sequenceView(pending)!
  expect(view.active).toBe(1)
  const id = input(pending, view.options[0].id.split(':')[2])
  expect(resolveKeyMoment(copy, pending.id, id + '!')).toBeNull()
  expect(resolveKeyMoment(copy, pending.id, id)).toBeTruthy()
  expect(copy.players[copy.playerId].fitness).toBe(before - 4)
  expect(resolveKeyMoment(copy, pending.id, id)).toBeNull()
  expect(importWorld(exportWorld(copy)).lastMatch).toEqual(copy.lastMatch)
})

it('同一脚远射能靠弧线避开门将反制，能力透支时不能使用绝技', () => {
  const { report } = playToKeyMoments()
  const m = report.keyMoments![0]
  Object.assign(m.duel!.field!, { keeper: 86, fitness: 20, technique: true })
  const options = sequenceView(m)!.options
  expect(options.some(o => o.id.endsWith(':arc'))).toBe(false)
  const id = 'seq:1:long'
  const pos = touchTarget(m, id)
  const route = id + '@' + pos.x + ',' + pos.y + ',90,40,'
  const kick = (curve: number) => sequenceView({ ...m, sequence: [route + curve] })!.last!.option
  const straight = kick(50)
  expect(straight.labelZh).toContain('对手觉醒封线')
  expect(kick(pos.x < 50 ? 25 : 75).successChance).toBeGreaterThan(straight.successChance)
})

it('重放拒绝伪造的斗志和无效位置', () => {
  const { world, report } = playToKeyMoments()
  const [first, second] = report.keyMoments!.filter(m => m.duel)
  second.duel!.field!.carry = 3
  expect(() => importWorld(exportWorld(world))).toThrow()
  second.duel!.field!.carry = 0
  Object.assign(first.duel!.field!, { role: 'COACH' })
  expect(() => importWorld(exportWorld(world))).toThrow()
})

it('直塞前能读出接应跑位，盯防强度改变线路', () => {
  const { report } = playToKeyMoments()
  const m = report.keyMoments![0]
  const read = () => sequenceView(m)!.options.find(o => o.id.endsWith(':split'))!
  m.duel!.field!.pressure = 38
  const open = read()
  expect(open.successBasisZh).toMatch(/前插/)
  m.duel!.field!.pressure = 95
  expect(read().successChance).toBeLessThan(open.successChance)
  expect(read().successBasisZh).toMatch(/盯防/)
})
