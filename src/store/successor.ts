import type { Successor } from '../domain'
import { saveSuccessor } from '../db'
import { createSuccessor } from '../world'
import { invalidateAi } from './aiActions'
import { messageOf } from './helpers'
import { IDLE_PLAYBACK } from './livePlayback'
import type { StoreGet, StoreSet } from './types'

export async function startSuccessor(set: StoreSet, get: StoreGet, spec: Successor) {
  const { world, saveId, busy } = get()
  if (busy || !saveId || !world?.retired) return false
  invalidateAi(set)
  set({ busy: true, error: null, notice: null })
  try {
    const next = createSuccessor(world, spec, new Date().toISOString())
    const summary = await saveSuccessor(saveId, world, next)
    set({ world: next, saveId: summary.id, busy: false, lastTurn: null, seasonTransition: null,
      livePlayback: IDLE_PLAYBACK, notice: '新生涯已独立保存。你可以随时在存档列表回看前代。' })
    await get().refreshSaves()
    return true
  } catch (error) {
    set({ busy: false, error: '传承失败，原档已保留。' + messageOf(error) })
    return false
  }
}
