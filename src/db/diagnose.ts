// 旧存档体检：只读诊断，保留原文不改；仅修复「可验证事实」（校验和重算、版本迁移补字段），
// 悬空引用、重复编号、越界值等无法凭空推断真伪的事实一律只报告，不生成半成品。
import { canonicalStringify, hashString } from '../lib'
import { assertWorld, saveEnvelopeSchema, CURRENT_SAVE_VERSION, type WorldState } from '../domain'
import { exportWorld, importWorld } from './repository'
import { migrateWorld } from './migrate'

export type IssueSeverity = 'fatal' | 'repaired'

export interface SaveIssue {
  code: string
  severity: IssueSeverity
  messageZh: string
}

export interface SaveDiagnosis {
  ok: boolean
  fatalIssues: SaveIssue[]
  repairedIssues: SaveIssue[]
  /** 无致命问题且确有可验证修复时的新导出文本；否则 null。 */
  repairedText: string | null
  backupName: string
  summaryZh: string
}

function fatal(code: string, messageZh: string): SaveIssue {
  return { code, severity: 'fatal', messageZh }
}

function repaired(code: string, messageZh: string): SaveIssue {
  return { code, severity: 'repaired', messageZh }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 悬空赛程引用：fixtures 指向不存在的俱乐部。真缺失不可臆造，判致命。 */
function scanDanglingRefs(world: Record<string, unknown>, out: SaveIssue[]): void {
  const clubs = isRecord(world.clubs) ? world.clubs : {}
  const fixtures = isRecord(world.fixtures) ? world.fixtures : {}
  for (const [id, raw] of Object.entries(fixtures)) {
    if (!isRecord(raw)) continue
    for (const side of ['homeId', 'awayId'] as const) {
      const clubId = raw[side]
      if (typeof clubId === 'string' && !Object.hasOwn(clubs, clubId)) {
        out.push(fatal('dangling-ref', `赛程 ${id} 的 ${side}「${clubId}」不在俱乐部名册中，无法判定应指向谁。`))
      }
    }
  }
}

function scanDuplicateNews(world: Record<string, unknown>, out: SaveIssue[]): void {
  const news = Array.isArray(world.news) ? world.news : []
  const seen = new Set<string>()
  for (const item of news) {
    const id = isRecord(item) ? item.id : undefined
    if (typeof id !== 'string') continue
    if (seen.has(id)) {
      out.push(fatal('duplicate-news-id', `新闻编号「${id}」重复，无法判定保留哪一条。`))
    }
    seen.add(id)
  }
}

function scanPlayerValues(world: WorldState, out: SaveIssue[]) {
  for (const [id, player] of Object.entries(world.players)) {
    if (player.id !== id) {
      out.push(fatal('player-id', '球员编号与名册不符，无法确认人物身份。'))
    }
    if ([player.fitness, player.morale].some(n => n < 0 || n > 100)) {
      out.push(fatal('out-of-range', '球员体能或士气超出 0 至 100，无法还原原值。'))
    }
  }
}

function checkStructure(raw: Record<string, unknown>, world: Record<string, unknown>) {
  const fatalIssues: SaveIssue[] = []
  scanDanglingRefs(world, fatalIssues)
  scanDuplicateNews(world, fatalIssues)
  if (fatalIssues.length) return report(fatalIssues, [], null)

  const result = saveEnvelopeSchema.safeParse(raw)
  if (!result.success) {
    const issue = result.error.issues[0]
    const field = issue?.path.join('.') || '存档'
    const code = issue?.path[0] === 'world' ? 'schema-invalid' : 'invalid-envelope'
    return report([fatal(code, `字段 ${field} 未通过校验，无法安全生成副本。`)], [], null)
  }
  const before = assertWorld(result.data.world)
  scanPlayerValues(before, fatalIssues)
  if (fatalIssues.length) return report(fatalIssues, [], null)
  return makeCopy(before, result.data.checksum)
}

function makeCopy(world: WorldState, checksum: string) {
  const changes: SaveIssue[] = []
  const uncertain = checksum !== hashString(canonicalStringify(world))
  if (uncertain) {
    changes.push(repaired('checksum', '副本按文件现有内容重算校验和，未更改或找回原始数值。'))
  }
  if (world.version < CURRENT_SAVE_VERSION) {
    changes.push(repaired('migration', `版本从 ${world.version} 升至 ${CURRENT_SAVE_VERSION}，按既有迁移规则补齐字段。`))
  }
  if (!changes.length) return report([], [], null, '存档健康，无需修复。')

  // 不携带来源编号，导入时只能新增。再经正式导入路径验证一次才提供下载。
  const text = exportWorld(migrateWorld(world))
  importWorld(text)
  const summary = uncertain
    ? '原文件校验和不符，无法确认原始数据是否完整。请先备份，导入副本后核对生涯记录。'
    : '旧版存档已迁移，副本可导入为新生涯。'
  return report([], changes, text, summary)
}

function inspect(raw: unknown): SaveDiagnosis {
  if (!isRecord(raw) || !isRecord(raw.world) || typeof raw.saveVersion !== 'number') {
    return report([fatal('invalid-envelope', '缺少存档封装或世界数据。')], [], null)
  }
  const versions = [raw.saveVersion, raw.world.version]
  if (versions.some(v => typeof v === 'number' && v > CURRENT_SAVE_VERSION)) {
    return report([fatal('future-version', '来自更新版本，请先更新游戏。')], [], null)
  }
  if (typeof raw.checksum !== 'string' || !raw.checksum.trim()) {
    return report([fatal('invalid-envelope', '缺少校验和，无法确认原文件完整性。')], [], null)
  }
  return checkStructure(raw, raw.world)
}

export function diagnoseSaveText(text: string): SaveDiagnosis {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return report([fatal('invalid-json', '文件不是有效 JSON。')], [], null)
  }
  try {
    return inspect(raw)
  } catch {
    return report([fatal('schema-invalid', '结构校验或迁移失败，未生成副本。请保留原件并尝试其他备份。')], [], null)
  }
}

function report(
  fatalIssues: SaveIssue[],
  repairedIssues: SaveIssue[],
  repairedText: string | null,
  summary?: string,
): SaveDiagnosis {
  const ok = fatalIssues.length === 0
  const summaryZh = summary ?? (ok
    ? `体检通过，自动修复 ${repairedIssues.length} 项可验证事实。`
    : `发现 ${fatalIssues.length} 项无法自动判定的问题，需人工核对。`)
  return {
    ok,
    fatalIssues,
    repairedIssues,
    repairedText,
    backupName: 'save-backup-before-repair.json',
    summaryZh,
  }
}
