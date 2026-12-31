import { expect, it, vi } from 'vitest'
import { playToKeyMoments } from '../fixtures/matchday'
import { advanceLiveMinute } from '../../src/engine/liveMinute'
import { autoResolveKeyMoments, resolveKeyMoment } from '../../src/engine/keyMoments'
import { playbackPhaseFor } from '../../src/store/livePlayback'
import { controlWindow } from '../../src/domain'
import * as beats from '../../src/engine/matchBeats'

function threat(minute: number, sub = false) {
  const { world, report } = playToKeyMoments()
  const side = report.homeId === world.clubId ? 'away' : 'home'
  world.players[world.playerId].position = 'GK'
  Object.assign(report, { userStarted: !sub, userMinutes: sub ? 30 : 90, currentMinute: minute - 1, keyMoments: [] })
  const original = beats.buildBeats
  const spy = vi.spyOn(beats, 'buildBeats').mockImplementationOnce(input => ({
    ...original(input), events: [], goalSide: side, possession: side, carrierId: undefined,
  }))
  const before = report[side === 'away' ? 'awayGoals' : 'homeGoals']
  const shots = report.stats![side].shots
  const result = advanceLiveMinute(world)
  spy.mockRestore()
  return { world, report, result, before, shots, side } as const
}

it.each([true, false])('终场前射正交给门将，断点恢复并按实扑结算 %s', save => {
  const { world, report, result, before, shots, side } = threat(90)
  expect(result?.paused).toBe(true)
  expect(playbackPhaseFor(report)).toBe('awaiting')
  const w = structuredClone(world)
  const r = w.lastMatch!
  const m = r.keyMoments![0]
  expect(m.kind).toBe('save')
  expect(advanceLiveMinute(w)?.paused).toBe(true)
  const t = controlWindow(m, 'kick:1:block')
  const id = 'reflex@' + ((t.run === '左') === save ? 30 : 70) + ',57,65,' + t.timing + ',50'
  expect(resolveKeyMoment(w, m.id, id)).toBeTruthy()
  expect(m.outcome?.success).toBe(save)
  expect(r[side === 'away' ? 'awayGoals' : 'homeGoals']).toBe(before + Number(!save))
  expect(r.stats![side].shots).toBe(shots + 1)
  expect(r.goals.filter(g => g.minute === 90)).toHaveLength(Number(!save))
  expect(playbackPhaseFor(r)).toBe('ended')
  expect(resolveKeyMoment(w, m.id, id)).toBeNull()
})

it('替补门将在场前不拦截进球', () => {
  const { report, result } = threat(59, true)
  expect(result?.goalSide).toBeTruthy()
  expect(report.keyMoments).toHaveLength(0)
})

it('半场延后至扑救结算，自动模式不在新增射门卡住', () => {
  const { world, report, result } = threat(45)
  expect(result?.paused).toBe(true)
  expect(report.halfTimeHomeGoals).toBeUndefined()
  autoResolveKeyMoments(world)
  expect(report.currentMinute).toBe(90)
  expect(report.keyMoments?.every(m => m.outcome && !m.directed)).toBe(true)
  expect(report.halfTimeHomeGoals).toBe(report.goals.filter(g => g.minute <= 45 && g.side === 'home').length)
})


it('新防守回合第二步补救的方向时机和第一步一样由手操决定', async () => {
  const { academyTrial, manualChoice, touchTarget } = await import('../../src/domain')
  const m = academyTrial(2, 'shield', true)
  m.id = 'km:defense:retry:1'
  m.kind = 'duel'
  const id = 'seq:2:recover'
  const o = { ...m.options[0], id }
  const x = touchTarget(m, id).x
  const w = controlWindow(m, id)
  const chance = (side: number) => manualChoice(m, o, id + '@' + side + ',57,65,' + w.timing + ',50', false)?.successChance
  expect(chance(x)).toBe(1)
  expect(chance(100 - x)).toBe(0)
})
