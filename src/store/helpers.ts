import { saveWorld } from '../db'
import type { SaveSummary, WorldState } from '../domain'
import type { StoreGet, StoreSet } from './types'

export function messageOf(error: unknown): string {
  if (error instanceof Error && error.name === 'QuotaExceededError') {
    return '存储空间不足，请先导出当前进度，再清理空间并重试。'
  }
  return error instanceof Error ? error.message : '发生了未知错误。'
}

export type PersistResult =
  | { ok: true; summary: SaveSummary }
  | { ok: false; error: string }

export async function persist(world: WorldState, saveId: string | null): Promise<PersistResult> {
  try {
    return { ok: true, summary: await saveWorld(world, saveId ?? undefined) }
  } catch (error) {
    return { ok: false, error: messageOf(error) }
  }
}

/** 写入由 IndexedDB 的重叠读写事务串行执行。旧回执绝不能挪动当前生涯指针。 */
export async function persistCurrent(set: StoreSet, get: StoreGet, world: WorldState): Promise<PersistResult> {
  const id = get().saveId
  const saved = await persist(world, id)
  if (get().saveId !== id) return saved
  if (saved.ok && !id) set({ saveId: saved.summary.id })
  if (!saved.ok) set({ error: `保存失败：${saved.error}` })
  return saved
}

/** 引擎成交后的写入只有一条路径：换世界、清错误、给播报、落盘。 */
export async function commitSettled(
  set: StoreSet,
  get: StoreGet,
  next: WorldState,
  notice: string,
): Promise<void> {
  next.updatedAt = new Date().toISOString()
  set({ world: next, error: null, notice })
  await persistCurrent(set, get, next)
}
