import { expect, it } from 'vitest'
import { playbackFor } from '../../src/store/livePlayback'
import { playToKeyMoments } from '../fixtures/matchday'

it('回归: 90 分钟保存并重入仍能操作门线球，处理后才终场', () => {
  const { world, report } = playToKeyMoments()
  const shot = { ...report.keyMoments![0], id:'km:defense:close:line:90', kind:'save' as const, minute:90 }
  report.keyMoments = [shot]
  report.currentMinute = 90
  const save = structuredClone(world)
  expect(playbackFor(save)).toMatchObject({ fixtureId: report.fixtureId, phase:'awaiting' })
  save.lastMatch!.keyMoments = []
  expect(playbackFor(save).phase).toBe('ended')
})