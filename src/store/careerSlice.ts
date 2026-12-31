import {
  createSaveId,
  deleteSave,
  diagnoseSaveText,
  getLastSaveId,
  hasSave,
  importSave,
  listSaves,
  loadWorld,
  saveWorld,
  replaceWithBackup,
  summarizeWorld,
} from '../db'
import { startSuccessor } from './successor'
import { startChallenge } from '../engine'
import { challengeOptions, displayName } from '../domain'
import type { CareerCreateOptions, WorldState } from '../domain'
import { loadApiKey } from '../platform'
import { enroll } from './academy'
import { generateWorld } from '../world'
import { invalidateAi } from './aiActions'
import { downloadWorld } from './exportSave'
import { messageOf, persist } from './helpers'
import { IDLE_PLAYBACK } from './livePlayback'
import type { GameStore, StoreGet, StoreSet, StoreSlice } from './types'

type CareerSlice = Pick<
  GameStore,
  | 'init'
  | 'refreshSaves'
  | 'createCareer'
  | 'startSuccessor'
  | 'loadGame'
  | 'saveNow'
  | 'removeSave'
  | 'updateSettings'
  | 'importFromText'
  | 'previewImport'
  | 'diagnoseSave'
  | 'exportCurrent'
  | 'world'
  | 'saveId'
  | 'saves'
  | 'busy'
  | 'hydrated'
>

async function refreshSaves(set: StoreSet): Promise<void> {
  try {
    const saves = await listSaves()
    set({ saves })
  } catch {
    set({ saves: [] })
  }
}

async function init(set: StoreSet): Promise<void> {
  const keyPromise = loadApiKey()
    .then((key) => {
      if (key) set({ aiKeyReady: true, aiKeyHint: '密钥已从本机载入' })
    })
    .catch(() => set({ aiKeyReady: false }))
  await refreshSaves(set)
  try {
    const lastSaveId = await getLastSaveId()
    if (lastSaveId) {
      const world = await loadWorld(lastSaveId)
      if (world) {
        await keyPromise
        set({ world, saveId: lastSaveId, hydrated: true })
        return
      }
    }
  } catch (error) {
    set({ error: `读取上次存档失败：${messageOf(error)}` })
  }
  await keyPromise
  set({ hydrated: true })
}

async function createCareer(
  set: StoreSet,
  get: StoreGet,
  options: CareerCreateOptions,
  trials?: string[][],
): Promise<void> {
  invalidateAi(set)
  set({ busy: true, error: null, notice: null })
  try {
    const now = new Date().toISOString()
    const world = generateWorld(challengeOptions(options), now)
    if (trials) enroll(world, options, trials)
    if (options.challenge) startChallenge(world, options.challenge)
    world.updatedAt = now
    const saveId = createSaveId(world)
    await saveWorld(world, saveId)
    set({
      world,
      saveId,
      lastTurn: null,
      seasonTransition: null,
      livePlayback: IDLE_PLAYBACK,
      busy: false,
      notice: '生涯已创建，并自动保存。',
    })
    await get().refreshSaves()
  } catch (error) {
    set({ busy: false, error: `创建生涯失败：${messageOf(error)}` })
    throw error
  }
}

async function loadGame(set: StoreSet, get: StoreGet, id: string): Promise<boolean> {
  invalidateAi(set)
  set({ busy: true, error: null, notice: null })
  try {
    const world = await loadWorld(id)
    if (!world) throw new Error('找不到这个存档。')
    set({
      world,
      saveId: id,
      lastTurn: null,
      seasonTransition: null,
      livePlayback: IDLE_PLAYBACK,
      busy: false,
    })
    const saved = await persist(world, id)
    if (!saved.ok) set({ error: `保存失败：${saved.error}` })
    await get().refreshSaves()
    return true
  } catch (error) {
    set({ busy: false, error: `读取存档失败：${messageOf(error)}` })
    return false
  }
}

async function saveNow(set: StoreSet, get: StoreGet): Promise<boolean> {
  const world = get().world
  if (!world) return false
  const updated = { ...world, updatedAt: new Date().toISOString() }
  const result = await persist(updated, get().saveId)
  if (get().world !== world) return result.ok
  if (!result.ok) {
    set({ error: `保存失败：${result.error}` })
    return false
  }
  set({ world: updated, saveId: result.summary.id, notice: '已保存。' })
  await get().refreshSaves()
  return true
}

async function removeSave(set: StoreSet, get: StoreGet, id: string): Promise<boolean> {
  try {
    if (get().saveId === id) invalidateAi(set)
    await deleteSave(id)
    if (get().saveId === id) {
      set({
        world: null,
        saveId: null,
        lastTurn: null,
        seasonTransition: null,
        livePlayback: IDLE_PLAYBACK,
      })
    }
    await get().refreshSaves()
    set({ notice: '存档已删除。' })
    return true
  } catch (error) {
    set({ error: `删除存档失败：${messageOf(error)}` })
    return false
  }
}

function updateSettings(
  set: StoreSet,
  get: StoreGet,
  patch: Partial<WorldState['settings']>,
): void {
  const world = get().world
  if (!world) return
  const next = { ...world, settings: { ...world.settings, ...patch } }
  set({ world: next })
  void persist(next, get().saveId).then((result) => {
    if (!result.ok) set({ error: `保存失败：${result.error}` })
    return get().refreshSaves()
  })
}

async function previewImport(text: string) {
  const { world, saveId } = importSave(text)
  if (!saveId) return null
  const local = await loadWorld(saveId, { readOnly: true })
  return local ? { local: summarizeWorld(local, saveId), incoming: summarizeWorld(world, saveId) } : null
}

async function importFromText(set: StoreSet, get: StoreGet, text: string, mode?: 'copy' | 'replace'): Promise<boolean> {
  invalidateAi(set)
  set({ busy: true, error: null, notice: null })
  try {
    const { world, saveId: sourceId } = importSave(text)
    world.updatedAt = new Date().toISOString()
    // 只有文件自己写明来源 id、而且本机确实有这一条，才原位覆盖；否则新建，绝不抹掉别人的生涯。
    const reuse = mode !== 'copy' && sourceId && (await hasSave(sourceId))
    const saveId = reuse && sourceId ? sourceId : createSaveId(world)
    if (mode === 'replace' && sourceId) await replaceWithBackup(world, sourceId)
    else await saveWorld(world, saveId)
    set({
      world,
      saveId,
      lastTurn: null,
      seasonTransition: null,
      livePlayback: IDLE_PLAYBACK,
      busy: false,
      notice:
        saveId === sourceId
          ? `已覆盖原存档：${displayName(world.players[world.playerId]) || '球员'} 的生涯。`
          : `已导入 ${displayName(world.players[world.playerId]) || '球员'} 的生涯。`,
    })
    await get().refreshSaves()
    return true
  } catch (error) {
    set({ busy: false, error: `导入失败：${messageOf(error)}` })
    return false
  }
}

async function exportCurrent(set: StoreSet, get: StoreGet): Promise<void> {
  const world = get().world
  if (!world) return
  const result = await downloadWorld(world, get().saveId)
  if (result.ok) {
    set({ notice: result.locationZh, error: null })
    return
  }
  // 取消分享不是失败：文件已经写进缓存，只是用户没继续。
  if (result.reason === 'canceled') {
    set({ notice: result.messageZh, error: null })
    return
  }
  set({ notice: null, error: result.messageZh })
}

export const createCareerSlice: StoreSlice<CareerSlice> = (set, get) => ({
  world: null,
  saveId: null,
  saves: [],
  busy: false,
  hydrated: false,

  init: () => init(set),
  refreshSaves: () => refreshSaves(set),
  startSuccessor: spec => startSuccessor(set, get, spec),
  createCareer: (options, trials) => createCareer(set, get, options, trials),
  loadGame: (id) => loadGame(set, get, id),
  saveNow: () => saveNow(set, get),
  removeSave: (id) => removeSave(set, get, id),
  updateSettings: (patch) => updateSettings(set, get, patch),
  previewImport,
  importFromText: (text, mode) => importFromText(set, get, text, mode),
  diagnoseSave: (text) => diagnoseSaveText(text),
  exportCurrent: () => exportCurrent(set, get),
})
