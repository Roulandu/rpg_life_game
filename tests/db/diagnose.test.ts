import { describe, expect, it } from 'vitest'
import { buildEnvelope, exportWorld, importWorld } from '../../src/db'
import { diagnoseSaveText } from '../../src/db/diagnose'
import { CURRENT_SAVE_VERSION } from '../../src/domain'
import { readyWorld } from '../fixtures/matchday'

function cleanFile(): string {
  return exportWorld(readyWorld(42), 'save:clean')
}

function tamperedFile(): string {
  const text = cleanFile()
  const envelope = JSON.parse(text) as {
    world: { playerId: string; players: Record<string, { morale: number }> }
    checksum: string
  }
  const user = envelope.world.players[envelope.world.playerId]!
  user.morale = Math.max(0, user.morale - 7)
  envelope.checksum = '0000000000000000'
  return JSON.stringify(envelope)
}

function legacyFile(): string {
  const world = readyWorld(42)
  world.version = 11
  delete (world as { staff?: unknown }).staff
  return JSON.stringify(buildEnvelope(world, 'save:legacy'))
}

describe('X06 存档体检：可验证修复', () => {
  it('健康存档：无需修复，只出报告', () => {
    const report = diagnoseSaveText(cleanFile())
    expect(report.ok).toBe(true)
    expect(report.repairedIssues).toEqual([])
    expect(report.fatalIssues).toEqual([])
    expect(report.repairedText).toBeNull()
    expect(report.backupName).toContain('backup')
    expect(report.summaryZh).toContain('健康')
  })

  it('校验和不符：仅重算文件校验和，保留当前内容并另存副本', () => {
    const report = diagnoseSaveText(tamperedFile())
    expect(report.repairedIssues.some(i => i.code === 'checksum')).toBe(true)
    expect(report.ok).toBe(true)
    expect(report.repairedText).toBeTruthy()
    const repaired = importWorld(report.repairedText!)
    const tampered = JSON.parse(tamperedFile()) as { world: { players: Record<string, { morale: number }> } }
    const firstId = Object.keys(tampered.world.players)[0]!
    expect(repaired.players[firstId]!.morale).toBe(tampered.world.players[firstId]!.morale)
  })

  it('旧版存档：迁移补字段记为已修复，修复副本可导入且版本到位', () => {
    const report = diagnoseSaveText(legacyFile())
    expect(report.fatalIssues.map(i => i.code + i.messageZh)).toEqual([])
    expect(report.ok).toBe(true)
    expect(report.repairedIssues.some(i => i.code === 'migration')).toBe(true)
    const repaired = importWorld(report.repairedText!)
    expect(repaired.version).toBe(CURRENT_SAVE_VERSION)
    expect(JSON.parse(report.repairedText!).world.version).toBe(CURRENT_SAVE_VERSION)
  })

  it('体检不改原文，修复副本再体检幂等', () => {
    const original = tamperedFile()
    const snapshot = original.slice()
    const report = diagnoseSaveText(original)
    expect(original).toBe(snapshot)
    expect(report.repairedText).toBeTruthy()
    const again = diagnoseSaveText(report.repairedText!)
    expect(again.ok).toBe(true)
    expect(again.repairedIssues).toEqual([])
    expect(again.repairedText).toBeNull()
  })
})

describe('X06 存档体检：不臆造事实', () => {
  it('不可验证的事实只报告不修：重复新闻编号与悬空赛程引用', () => {
    const text = cleanFile()
    const envelope = JSON.parse(text) as {
      world: { news: { id: string }[]; fixtures: Record<string, { homeId: string }> }
      checksum: string
    }
    const fixtureKey = Object.keys(envelope.world.fixtures)[0]!
    const shared = { id: 'news:dup', season: 1, week: 1, title: 'A', body: 'B', kind: 'match' }
    envelope.world.news.push({ ...shared }, { ...shared })
    envelope.world.fixtures[fixtureKey]!.homeId = 'club:does-not-exist'
    const report = diagnoseSaveText(JSON.stringify(envelope))
    expect(report.ok).toBe(false)
    expect(report.fatalIssues.some(i => i.code === 'duplicate-news-id')).toBe(true)
    expect(report.fatalIssues.some(i => i.code === 'dangling-ref')).toBe(true)
    expect(report.repairedText).toBeNull()
  })

  it('脏结构只跳过不误报：非对象赛程与非字符串新闻编号不崩溃', () => {
    const envelope = JSON.parse(cleanFile()) as {
      world: { news: unknown[]; fixtures: Record<string, unknown> }
    }
    envelope.world.news.push('我是字符串', 42)
    envelope.world.fixtures['fixture:garbage'] = 'not-an-object'
    const report = diagnoseSaveText(JSON.stringify(envelope))
    expect(report.fatalIssues.filter(i => i.code === 'duplicate-news-id')).toEqual([])
    expect(report.fatalIssues.filter(i => i.code === 'dangling-ref'
      && i.messageZh.includes('fixture:garbage'))).toEqual([])
  })

  it('更高版本与坏 JSON 直接拒绝，不做降级迁移', () => {
    const future = JSON.parse(cleanFile()) as { saveVersion: number }
    future.saveVersion = CURRENT_SAVE_VERSION + 1
    expect(diagnoseSaveText(JSON.stringify(future)).fatalIssues[0]?.code).toBe('future-version')
    const broken = diagnoseSaveText('{not json')
    expect(broken.ok).toBe(false)
    expect(broken.fatalIssues[0]?.code).toBe('invalid-json')
  })

  it('封套缺字段直接判致命', () => {
    const report = diagnoseSaveText(JSON.stringify({ format: 'green-pitch', nope: 1 }))
    expect(report.fatalIssues[0]?.code).toBe('invalid-envelope')
    expect(report.repairedText).toBeNull()
  })

  it('迁移后仍非法：报 schema-invalid 且不产出修复副本', () => {
    const world = readyWorld(42)
    world.version = 11
    delete (world as { staff?: unknown }).staff
    world.playerId = 'player:gone'
    const report = diagnoseSaveText(JSON.stringify(buildEnvelope(world, 'save:broken')))
    expect(report.ok).toBe(false)
    expect(report.fatalIssues.some(i => i.code === 'schema-invalid')).toBe(true)
    expect(report.repairedText).toBeNull()
  })
})

describe('X06 完整校验与安全另存', () => {
  it.each(['format', 'engineVersion', 'exportedAt', 'checksum'])('缺少 %s 不能误报健康', key => {
    const envelope = JSON.parse(cleanFile())
    delete envelope[key]
    expect(diagnoseSaveText(JSON.stringify(envelope))).toMatchObject({
      ok: false, repairedText: null, repairedIssues: [],
    })
  })

  it('即使校验和匹配，也必须检查当前版本的角色引用', () => {
    const w = readyWorld(42)
    w.playerId = 'missing'
    const report = diagnoseSaveText(exportWorld(w))
    expect(report.ok).toBe(false)
    expect(report.fatalIssues[0].code).toBe('schema-invalid')
    expect(report.repairedText).toBeNull()
  })

  it('拒绝无效周数和坏引用，不能把未生成的副本标为已修复', () => {
    const envelope = JSON.parse(cleanFile())
    envelope.world.week = 1000
    const report = diagnoseSaveText(JSON.stringify(envelope))
    expect(report).toMatchObject({ ok: false, repairedIssues: [], repairedText: null })
    envelope.world.week = 1
    Object.values<{ homeId: string }>(envelope.world.fixtures)[0].homeId = 'constructor'
    const bad = diagnoseSaveText(JSON.stringify(envelope))
    expect(bad.fatalIssues.some(i => i.code === 'dangling-ref')).toBe(true)
    expect(bad.repairedIssues).toEqual([])
  })

  it('校验异常只重建文件封装并警示，不假称找回原值，禁止覆盖来源档', () => {
    const report = diagnoseSaveText(tamperedFile())
    expect(report.summaryZh).toContain('无法确认')
    const incoming = JSON.parse(report.repairedText!)
    expect(incoming.saveId).toBeUndefined()
    expect(incoming.world).toEqual(JSON.parse(tamperedFile()).world)
    expect(JSON.parse(diagnoseSaveText(legacyFile()).repairedText!).saveId).toBeUndefined()
  })

  it('格式错误或世界版本过新时也拒绝生成副本', () => {
    const envelope = JSON.parse(cleanFile())
    envelope.format = 'other'
    expect(diagnoseSaveText(JSON.stringify(envelope)).ok).toBe(false)
    const newer = readyWorld(42)
    newer.version = CURRENT_SAVE_VERSION + 1
    expect(diagnoseSaveText(exportWorld(newer)).fatalIssues[0].code).toBe('future-version')
  })
})

it('拒绝结构合法但体能越界的数值，避免把损坏事实带入副本', () => {
  const file = JSON.parse(cleanFile())
  file.world.players[file.world.playerId].fitness = 101
  const result = diagnoseSaveText(JSON.stringify(file))
  expect(result).toMatchObject({ ok: false, repairedText: null })
  expect(result.fatalIssues[0].code).toBe('out-of-range')
})
