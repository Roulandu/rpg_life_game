import { expect, it } from 'vitest'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { exportWorld, importWorld } from '../../src/db'
import { resolveKeyMoment } from '../../src/engine/keyMoments'
import { saveV37 } from '../fixtures/saveV37'

it('v37 未决直播补入口，保留时间与比分，重复升级和段中往返完全一致', () => {
  const old = saveV37()
  const w = importWorld(exportWorld(old))
  expect(w.version).toBe(CURRENT_SAVE_VERSION)
  const m = w.lastMatch!.keyMoments![0]
  expect(m.sequence).toEqual([])
  expect(w.lastMatch!.currentMinute).toBe(old.lastMatch!.currentMinute)
  expect(w.lastMatch!.goals).toEqual(old.lastMatch!.goals)
  expect(importWorld(exportWorld(w))).toEqual(w)
  resolveKeyMoment(w, m.id, 'seq:1:combine')
  const restored = importWorld(exportWorld(w))
  expect(restored.lastMatch!.keyMoments![0].sequence).toEqual(['seq:1:combine'])
  resolveKeyMoment(w, m.id, 'seq:2:shoot')
  resolveKeyMoment(restored, m.id, 'seq:2:shoot')
  expect(restored).toEqual(w)
})

it('拒绝越级选择、第三段与无限延伸的路径', () => {
  const w = importWorld(exportWorld(saveV37()))
  const moments = w.lastMatch!.keyMoments!
  for (const invalid of [['seq:2:shoot'], Array(5).fill('seq:1:combine')]) {
    moments[0].sequence = invalid
    expect(() => importWorld(exportWorld(w))).toThrow(/连续攻防/)
  }
  moments[0].sequence = []
  moments[2].sequence = []
  expect(() => importWorld(exportWorld(w))).toThrow(/连续攻防/)
})
