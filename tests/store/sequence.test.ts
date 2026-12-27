import { expect, it } from 'vitest'
import { loadWorld, saveWorld } from '../../src/db'
import { createMatchSlice } from '../../src/store/matchSlice'
import { useGameStore } from '../../src/store'
import { playbackFor } from '../../src/store/livePlayback'
import { playToKeyMoments } from '../fixtures/matchday'

it('中间一步落盘且保持停表，重开后可跳过并结算', async () => {
  const { world, report } = playToKeyMoments()
  const saveId = 'save:sequence'
  await saveWorld(world, saveId)
  const m = report.keyMoments![0]
  useGameStore.setState({ world, saveId, livePlayback: playbackFor(world) })
  const state = useGameStore.getState
  const slice = createMatchSlice(useGameStore.setState, state, useGameStore)
  const first = slice.resolveKeyMoment(m.id, 'seq:1:combine')
  expect(state().busy).toBe(true)
  expect(state().world!.lastMatch!.keyMoments![0].sequence).toEqual([])
  await first
  expect(state().busy).toBe(false)
  const loaded = await loadWorld(saveId)
  expect(loaded!.lastMatch!.keyMoments![0].sequence).toEqual(['seq:1:combine'])
  expect(state().livePlayback.phase).toBe('awaiting')
  expect(playbackFor(loaded).phase).toBe('awaiting')
  useGameStore.setState({ world: loaded, livePlayback: playbackFor(loaded) })
  await state().skipKeyMoments()
  expect(state().world!.lastMatch!.status).toBe('final')
  expect(state().world!.lastMatch!.keyMoments![0].outcome).toBeDefined()
})
