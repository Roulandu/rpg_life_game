import { displayName, overall } from '../domain'
import {
  CURRENT_SAVE_VERSION,
  SAVE_FORMAT,
  type SaveEnvelope,
  assertWorld,
  saveEnvelopeSchema,
} from '../domain'
import type { SaveRecord, SaveSummary, WorldState } from '../domain'
import { hashString } from '../lib'
import { canonicalStringify } from '../lib'
import { db } from './db'
import { migrateWorld } from './migrate'

const LAST_SAVE_KEY = 'lastSaveId'

function sortByUpdatedAtDesc(a: SaveSummary, b: SaveSummary): number {
  if (a.updatedAt === b.updatedAt) return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  return a.updatedAt < b.updatedAt ? 1 : -1
}

export function createSaveId(world: WorldState): string {
  return `save:${world.seed}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 6)}`
}

export function summarizeWorld(world: WorldState, id: string): SaveSummary {
  const user = world.players[world.playerId]
  const club = world.clubs[world.clubId]
  return {
    id,
    playerName: displayName(user) || '未知球员',
    clubName: club?.nameZh ?? '自由球员',
    season: world.season,
    week: world.week,
    day: world.day ?? 1,
    age: user?.age ?? 0,
    overall: user ? overall(user) : 0,
    seed: world.seed,
    createdAt: world.createdAt,
    updatedAt: world.updatedAt,
  }
}

export async function saveWorld(world: WorldState, id?: string): Promise<SaveSummary> {
  const saveId = id ?? createSaveId(world)
  const record: SaveRecord = {
    id: saveId,
    summary: summarizeWorld(world, saveId),
    world,
  }
  await db.transaction('rw', db.saves, db.meta, async () => {
    await db.saves.put(record)
    await setLastSaveId(saveId)
  })
  return record.summary
}

/** 备份与替换同一事务，失败不留下重复存档，也不移动最近存档指针。 */
export async function replaceWithBackup(world: WorldState, id: string): Promise<void> {
  await db.transaction('rw', db.saves, db.meta, async () => {
    const original = await db.saves.get(id)
    if (!original) throw new Error('原存档已不存在，请重新选择文件。')
    const backup = 'backup:' + createSaveId(original.world)
    await db.saves.add({ ...original, id: backup, summary: summarizeWorld(original.world, backup) })
    await saveWorld(world, id)
  })
}

export function loadWorld(id: string, options?: { readOnly: boolean }): Promise<WorldState | null> {
  const preview = options?.readOnly ?? false
  return db.transaction(preview ? 'r' : 'rw', db.saves, () => readWorld(id, preview))
}

async function readWorld(id: string, preview: boolean): Promise<WorldState | null> {
  const record = await db.saves.get(id)
  if (!record) return null
  const parsed = assertWorld(record.world)
  const world = migrateWorld(parsed)
  if (!preview && world !== parsed) {
    await db.saves.put({
      id: record.id,
      summary: summarizeWorld(world, record.id),
      world,
    })
  }
  return world
}

/** 事务内再核验父档，add 确保新档撞号也不覆盖任何既有记录。 */
export async function saveSuccessor(sourceId: string, source: WorldState, next: WorldState) {
  const world = assertWorld(next)
  const id = createSaveId(world)
  const summary = summarizeWorld(world, id)
  const parent = world.office?.heritage?.ancestors.at(-1)
  if (world.retired || world.seed !== source.seed || parent?.id !== source.playerId || world.season !== source.season) {
    throw new Error('传承存档与原生涯不匹配')
  }
  const snapshot = canonicalStringify(source)
  await db.transaction('rw', db.saves, db.meta, async () => {
    const original = await readWorld(sourceId, true)
    if (!original?.retired || canonicalStringify(original) !== snapshot) {
      throw new Error('原存档已改变或不存在，请重新载入')
    }
    await db.saves.add({ id, summary, world })
    await setLastSaveId(id)
  })
  return summary
}

export async function listSaves(): Promise<SaveSummary[]> {
  const records = await db.saves.toArray()
  const summaries: SaveSummary[] = []
  for (const record of records) {
    try {
      summaries.push(summarizeWorld(record.world, record.id))
    } catch {
      console.warn(`跳过无法解析的存档：${record.id}`)
    }
  }
  return summaries.sort(sortByUpdatedAtDesc)
}

export async function deleteSave(id: string): Promise<void> {
  await db.transaction('rw', db.saves, db.meta, async () => {
    await db.saves.delete(id)
    if ((await getLastSaveId()) === id) await clearLastSaveId()
  })
}

export async function getLastSaveId(): Promise<string | null> {
  const row = await db.meta.get(LAST_SAVE_KEY)
  return row?.value ?? null
}

export async function setLastSaveId(id: string): Promise<void> {
  await db.meta.put({ key: LAST_SAVE_KEY, value: id })
}

export async function clearLastSaveId(): Promise<void> {
  await db.meta.delete(LAST_SAVE_KEY)
}

export function buildEnvelope(world: WorldState, saveId?: string): SaveEnvelope {
  const payload = canonicalStringify(world)
  return {
    format: SAVE_FORMAT,
    saveVersion: CURRENT_SAVE_VERSION,
    engineVersion: world.engineVersion,
    exportedAt: new Date().toISOString(),
    checksum: hashString(payload),
    ...(saveId ? { saveId } : {}),
    world,
  }
}

export function exportWorld(world: WorldState, saveId?: string): string {
  return JSON.stringify(buildEnvelope(world, saveId))
}

/**
 * 导入的完整结论：迁移好的世界 + 文件里写明的来源存档 id。
 * 来源 id 只可能来自本机导出的文件，所以命中已有存档时才允许原位覆盖；没写就只能新建。
 */
export function importSave(text: string): { world: WorldState; saveId: string | null } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('不是有效的 JSON 文件。')
  }

  const result = saveEnvelopeSchema.safeParse(parsed)
  if (!result.success) {
    const issue = result.error.issues[0]
    const path = issue?.path.join('.') ?? ''
    throw new Error(`存档格式无效${path ? `（${path}）` : ''}：${issue?.message ?? '未知错误'}`)
  }

  const envelope = result.data
  if (envelope.saveVersion > CURRENT_SAVE_VERSION) {
    throw new Error('这个存档来自更新版本的游戏，请先更新。')
  }

  const world = assertWorld(envelope.world)
  // 历史文件的校验值基于原始快照，校验前不能把已退出的字段从快照中剔除。
  const snapshot = world.version < CURRENT_SAVE_VERSION ? (parsed as { world: unknown }).world : world
  const expected = hashString(canonicalStringify(snapshot))
  if (expected !== envelope.checksum) {
    throw new Error('存档校验失败，文件可能已损坏。')
  }

  return { world: migrateWorld(world), saveId: envelope.saveId ?? null }
}

export function importWorld(text: string): WorldState {
  return importSave(text).world
}

export async function hasSave(id: string): Promise<boolean> {
  return (await db.saves.get(id)) !== undefined
}
