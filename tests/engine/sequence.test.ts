import { expect, it } from 'vitest'
import { autoResolveKeyMoments, resolveKeyMoment } from '../../src/engine/keyMoments'
import { playToKeyMoments } from '../fixtures/matchday'

it('每场只开放两个运动战回合，点球和任意球保持原规则', () => {
  const { report } = playToKeyMoments(42)
  expect(report.keyMoments!.filter(m => m.sequence).map(m => m.kind)).toEqual(['throughBall', 'counterAttack'])
})

it('突破后同分钟等待下一步，拒绝重复点击和回头改选，不能提前计分', () => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  const before = [report.userGoals, report.userAssists, report.events.length]
  expect(resolveKeyMoment(world, m.id, 'seq:1:dribble')).toBe(report)
  expect(m.sequence).toEqual(['seq:1:dribble'])
  expect(m.outcome).toBeUndefined()
  expect(report.currentMinute).toBe(m.minute)
  expect([report.userGoals, report.userAssists, report.events.length]).toEqual(before)
  expect(resolveKeyMoment(world, m.id, 'seq:1:dribble')).toBeNull()
  expect(resolveKeyMoment(world, m.id, m.defaultOptionId)).toBeNull()
  expect(resolveKeyMoment(world, m.id, 'seq:2:shoot', { advance: false })).toBe(report)
  autoResolveKeyMoments(world)
  expect(m.outcome).toBeDefined()
  expect(m.sequence!.length).toBeGreaterThanOrEqual(2)
  const score = [report.homeGoals, report.awayGoals, report.events.length]
  autoResolveKeyMoments(world)
  expect([report.homeGoals, report.awayGoals, report.events.length]).toEqual(score)
})

it('传切被断可反抢，回防结束该段，后续回合仍可自动踢完', () => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  m.roll = 0.999
  expect(resolveKeyMoment(world, m.id, 'seq:1:combine')).toBe(report)
  expect(report.liveState?.possession).toBe(report.homeId === world.clubId ? 'away' : 'home')
  expect(resolveKeyMoment(world, m.id, 'seq:2:shoot')).toBeNull()
  expect(resolveKeyMoment(world, m.id, 'seq:2:recover')).toBe(report)
  expect(m.outcome?.textZh).toMatch(/回防/)
  expect(m.sequence).toHaveLength(2)
  expect(autoResolveKeyMoments(world)?.currentMinute).toBe(90)
})

it.each([
  { roll: 0.001, path: ['dribble', 'shoot', 'rebound'], shots: 2, assist: false },
  { roll: 0.019, path: ['combine', 'square', 'press', 'launch'], shots: 1, assist: true },
  { roll: 0.007, path: ['dribble', 'shoot'], shots: 1, assist: false },
])('连续攻防 $path 只记一次得分，扑出另计射正', ({ roll, path, shots, assist }) => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  m.roll = roll
  const side = report.homeId === world.clubId ? 'home' : 'away'
  const stats = report.stats![side]
  const before = { ...stats }
  const count = report.goals.length
  for (const [i, key] of path.entries()) {
    expect(report.goals.length).toBe(count)
    expect(resolveKeyMoment(world, m.id, 'seq:' + (i + 1) + ':' + key, { advance: false })).toBe(report)
  }
  expect(report.goals).toHaveLength(count + 1)
  expect(m.outcome).toMatchObject({ goal: !assist, assist })
  expect(stats.shots).toBe(before.shots + shots)
  expect(stats.shotsOnTarget).toBe(before.shotsOnTarget + shots)
  expect(resolveKeyMoment(world, m.id, m.outcome!.optionId)).toBeNull()
  expect(report.goals).toHaveLength(count + 1)
})

it('反抢后跳过与亲自稳住球权再跳过的世界完全相同', () => {
  const { world, report } = playToKeyMoments()
  const m = report.keyMoments![0]
  m.roll = 0.019
  for (const id of ['seq:1:combine', 'seq:2:square', 'seq:3:press']) {
    resolveKeyMoment(world, m.id, id)
  }
  const manual = structuredClone(world)
  resolveKeyMoment(manual, m.id, 'seq:4:reset')
  autoResolveKeyMoments(world)
  autoResolveKeyMoments(manual)
  expect(m.sequence!.at(-1)).toBe('seq:4:reset')
  expect(world).toEqual(manual)
})

it('防守回合上抢后进入反击，定位球及第三个运动战回合不接受连续动作', () => {
  const { world, report } = playToKeyMoments(2)
  const [first, second, third] = report.keyMoments!
  resolveKeyMoment(world, first.id, first.defaultOptionId)
  second.roll = 0.01
  expect(resolveKeyMoment(world, second.id, 'seq:1:anticipate')).toBe(report)
  expect(resolveKeyMoment(world, second.id, 'seq:2:reset')).toBe(report)
  expect(second.outcome?.textZh).toContain('抢到球权')
  expect(resolveKeyMoment(world, third.id, 'seq:1:combine')).toBeNull()
  const other = playToKeyMoments(42)
  expect(resolveKeyMoment(other.world, other.report.keyMoments![0].id, 'seq:1:combine')).toBeNull()
})
