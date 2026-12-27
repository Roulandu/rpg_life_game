import { saveV60 } from '../fixtures/saveV60'
import { saveV59 } from '../fixtures/saveV59'
import { saveV58 } from '../fixtures/saveV58'
import { saveV57 } from '../fixtures/saveV57'
import { saveV56 } from '../fixtures/saveV56'
import { saveV55 } from '../fixtures/saveV55'
import { saveV54 } from '../fixtures/saveV54'
import { saveV53 } from '../fixtures/saveV53'
import { saveV52 } from '../fixtures/saveV52'
import { saveV51 } from '../fixtures/saveV51'
import { saveV50 } from '../fixtures/saveV50'
import { saveV49 } from '../fixtures/saveV49'
import { saveV48 } from '../fixtures/saveV48'
import { saveV47 } from '../fixtures/saveV47'
import { saveV46 } from '../fixtures/saveV46'
import { saveV45 } from '../fixtures/saveV45'
import { saveV44 } from '../fixtures/saveV44'
import { saveV43 } from '../fixtures/saveV43'
import { saveV42 } from '../fixtures/saveV42'
import { saveV41 } from '../fixtures/saveV41'
import { saveV40 } from '../fixtures/saveV40'
import { saveV39 } from '../fixtures/saveV39'
import { saveV38 } from '../fixtures/saveV38'
import { saveV37 } from '../fixtures/saveV37'
import { prior30, prior31, prior32, prior33, prior34, prior35, prior36 } from '../fixtures/legacyOffice'
import { expect, it } from 'vitest'
import { buildEnvelope, exportWorld, importWorld } from '../../src/db'
import { CURRENT_SAVE_VERSION, type WorldState } from '../../src/domain'
import { legacyWorld } from '../fixtures/legacySave'
import { liveV2World } from '../fixtures/saveV2'
import { liveV3World } from '../fixtures/saveV3'
import { v4World } from '../fixtures/saveV4'
import { v5LiveWorld } from '../fixtures/saveV5'
import { v6BusySundayWorld } from '../fixtures/saveV6'
import { v7LiveWorld } from '../fixtures/saveV7'
import { v8LiveWorld } from '../fixtures/saveV8'
import { v9LiveWorld } from '../fixtures/saveV9'
import { v10LiveWorld } from '../fixtures/saveV10'
import { v11LiveWorld } from '../fixtures/saveV11'
import { v12LiveWorld } from '../fixtures/saveV12'
import { legacyCareer } from '../fixtures/saveV13'
import { readyWorld } from '../fixtures/matchday'

function prior29() {
  const w = readyWorld(42)
  w.version = 29
  w.engineVersion = '0.37.0'
  w.international!.matches = [{ season: w.season, week: 6, tier: 'U17', opponent: '日本',
    scored: 1, conceded: 0, goals: 1, assists: 0, minutes: 90 }]
  return w
}

function prior28() {
  const w = readyWorld(1)
  w.version = 28
  w.engineVersion = '0.36.0'
  delete w.departed
  return w
}

function prior27() {
  const w = readyWorld(42)
  w.version = 27
  w.engineVersion = '0.35.0'
  // 迁移前导出的 v27 首轮加薪职业中心快照。
  w.office = { connections: {}, market: [], sequence: 1, counter: { '2026:4:club:ENG:2:20:transfer': 1 },
    refused: [], memories: [], carValue: 0 }
  return w
}

function prior26() {
  const w = readyWorld()
  w.version = 26
  const parent = Object.keys(w.clubs).find(id => id !== w.clubId)!
  w.players[w.playerId].contract.clubId = parent
  w.office!.loan = { parent, until: w.season }
  return w
}

function prior25() {
  const w = readyWorld()
  w.version = 25
  w.office!.promise = '轮换培养'
  return w
}

function prior24() {
  const w = readyWorld()
  w.version = 24
  const deal = w.players[w.playerId].contract
  deal.releaseClause = 2500000
  delete deal.appearanceBonus
  return w
}

function prior23() {
  const w = readyWorld()
  w.version = 23
  w.international!.playoffs = [{ week: 38, home: 'A', away: 'B', a: 1, b: 0, winner: 'A' }]
  return w
}

function prior(version: 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22) {
  const w = readyWorld()
  w.version = version
  if (w.office) delete w.office.connections
  if (version < 22 && w.international) delete w.international.pyramid
  if (version < 21 && w.international) delete w.international.recent
  if (version < 20 && w.office) delete w.office.market
  if (version < 19) delete w.finance.statements
  if (version < 18) delete w.international
  if (version < 17) delete w.office
  if (version === 15) delete w.cupStartSeason
  return w
}

function verifyFields(version: number, migrated: WorldState) {
  if (version === 29) {
    expect(migrated.international!.pool).toBeUndefined()
    expect(migrated.international!.matches[0].goals).toBe(1)
  }
  if (version === 28) expect(migrated.departed).toBeUndefined()
  if (version === 23) expect(migrated.international!.playoffs![0]).toEqual({
    week: 38, home: 'A', away: 'B', a: 1, b: 0, winner: 'A', neutral: false,
  })
  if (version === 22) expect(migrated.office?.connections).toEqual({})
  if (version === 21) expect(migrated.international?.pyramid).toEqual({})
  if (version === 20) expect(migrated.international?.recent).toEqual([])
  if (version === 19) expect(migrated.office?.market).toEqual([])
}

const versions: (() => WorldState)[] = [
  legacyWorld, () => liveV2World().world, liveV3World, v4World, v5LiveWorld,
  v6BusySundayWorld, v7LiveWorld, v8LiveWorld, v9LiveWorld, v10LiveWorld, v11LiveWorld, v12LiveWorld,
  () => legacyCareer(13), () => legacyCareer(14), () => prior(15), () => prior(16), () => prior(17), () => prior(18), () => prior(19), () => prior(20), () => prior(21), () => prior(22), prior23, prior24, prior25, prior26, prior27, prior28, prior29, prior30, prior31, prior32, prior33, prior34, prior35, prior36, saveV37, saveV38, saveV39, saveV40, saveV41, saveV42, saveV43, saveV44, saveV45, saveV46, saveV47, saveV48, saveV49, saveV50, saveV51, saveV52, saveV53, saveV54, saveV55, saveV56, saveV57, saveV58, saveV59, saveV60,
]

it.each(versions.map((make, i) => ({ version: i + 1, make })))('历史档 v$version 经文件迁移及再导出保持进度', ({ version, make }) => {
  const source = make()
  expect(source.version).toBe(version)
  const envelope = { ...buildEnvelope(source), saveVersion: version }
  const migrated = importWorld(JSON.stringify(envelope))
  expect(migrated.version).toBe(CURRENT_SAVE_VERSION)
  verifyFields(version, migrated)
  if (version === 27) {
    expect(migrated.office!.transfers).toEqual([])
    expect(migrated.office!.counter).toEqual(source.office!.counter)
  }
  if (version === 26) expect(migrated.office!.loan).toMatchObject({ days: 0, hostPaid: 0, parentPaid: 0 })
  if (version === 25) {
    expect(migrated.office!.promise).toBe('轮换培养')
    expect(migrated.office!.playingTime).toBeUndefined()
  }
  if (version === 24) {
    const contract = migrated.players[migrated.playerId].contract
    expect(contract.appearanceBonus).toBeUndefined()
    expect(contract.releaseClause).toBe(2500000)
  }
  expect(migrated.season).toBe(source.season)
  if (source.lastMatch?.status === 'live') {
    const { currentMinute, homeGoals, awayGoals } = source.lastMatch
    expect(migrated.lastMatch).toMatchObject({ currentMinute, homeGoals, awayGoals })
    expect(migrated.lastMatch?.keyMoments?.map(m => m.outcome)).toEqual(source.lastMatch.keyMoments?.map(m => m.outcome))
  }
  expect(importWorld(exportWorld(migrated))).toEqual(migrated)
})

it('v24 不采信未定义的出场奖，迁移后再次加载不重写合同', () => {
  const w = prior24()
  w.players[w.playerId].contract.appearanceBonus = 999999
  const loaded = importWorld(JSON.stringify({ ...buildEnvelope(w), saveVersion: 24 }))
  expect(loaded.players[loaded.playerId].contract.appearanceBonus).toBeUndefined()
  expect(loaded.finance.balance).toBe(w.finance.balance)
  expect(importWorld(exportWorld(loaded))).toEqual(loaded)
})

it('v30 重名持仓升级后保留两笔现值、日期与现金，新档拒绝再次重复', () => {
  const source = prior30()
  const w = importWorld(exportWorld(source))
  const [a, b] = w.finance.investments
  expect(a.id).not.toBe(b.id)
  expect([a.openedSeason, b.openedSeason]).toEqual([2026, 2026])
  expect([a.value, b.value]).toEqual([700000, 400000])
  expect(w.finance.balance).toBe(source.finance.balance)
  expect(importWorld(exportWorld(w))).toEqual(w)
  b.id = a.id
  expect(() => importWorld(exportWorld(w))).toThrow(/持仓/)
})

it('v31 自有资产逐件迁移，租住不折现，新档拒绝重复编号和负估值', () => {
  const source = prior31()
  const w = importWorld(exportWorld(source))
  expect(w.finance.assets).toEqual(['一间租来的公寓'])
  const items = w.finance.personalAssets!
  expect(items.map(item => item.value)).toEqual([500000, 300000, 500000])
  expect(new Set(items.map(item => item.id)).size).toBe(3)
  expect(w.finance.balance).toBe(source.finance.balance)
  expect(importWorld(exportWorld(w))).toEqual(w)
  items[0].value = -1
  expect(() => importWorld(exportWorld(w))).toThrow()
  items[0].value = 500000
  items[0].id = items[1].id
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('v32 留下经核实的税费与旧合计，拒绝跨项伪造或重复月份', () => {
  const w = importWorld(exportWorld(prior32()))
  const rows = w.finance.statements!
  expect(rows[0].details).toEqual({ priorIncome: 5000, priorExpense: 2300, tax: 700 })
  expect(w.finance.pendingSplit).toMatchObject({ priorIncome: 125.25, priorExpense: 67.5 })
  expect(importWorld(exportWorld(w))).toEqual(w)
  rows.push(structuredClone(rows[0]))
  expect(() => importWorld(exportWorld(w))).toThrow()
  rows.pop()
  rows[0].details!.tax = 1
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('v33 保留未兑现赛前发言，兴趣归零，拒绝越界值和重复动态', () => {
  const w = importWorld(exportWorld(prior33()))
  expect(w.office!.statement?.bold).toBe(true)
  expect(w.office!.publicity).toEqual({ interest: 0, posts: [] })
  expect(importWorld(exportWorld(w))).toEqual(w)
  const media = w.office!.publicity!
  media.interest = 11
  expect(() => importWorld(exportWorld(w))).toThrow()
  media.interest = 0
  const post = { id: 'post', text: '赛后', feedback: '回应', day: 1, week: 1, season: w.season }
  media.posts.push(post, post)
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('v34 原记忆归到稳定人物编号，保留旧文，拒绝伪造身份与越界信任', () => {
  const w = importWorld(exportWorld(prior34()))
  const agent = Object.values(w.relationships).find(r => r.role === 'agent')!
  expect(w.office!.connections![agent.id].entries).toEqual(['谈过合同'])
  expect(importWorld(exportWorld(w))).toEqual(w)
  agent.trust = 101
  expect(() => importWorld(exportWorld(w))).toThrow()
  agent.trust = 50
  agent.id = 'unknown'
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('v35 保留周计划，不追溯旧活动，日程拒绝重复和非场外模板', () => {
  const w = importWorld(exportWorld(prior35()))
  expect(w.weekPlan.extra).toBe('family')
  expect(w.office!.stories).toEqual({ queue: [], started: {} })
  expect(importWorld(exportWorld(w))).toEqual(w)
  const state = w.office!.stories!
  const item = { line: 'family' as const, due: 200, follow: false }
  state.queue.push(item, item)
  expect(() => importWorld(exportWorld(w))).toThrow()
  state.queue.pop()
  Object.assign(item, { line: 'random' })
  expect(() => importWorld(exportWorld(w))).toThrow()
})

it('v36 保留在职员工和工资，拒绝重复角色与未来服务', () => {
  const old = prior36()
  const w = importWorld(exportWorld(old))
  expect(w.staff).toEqual(old.staff)
  expect(w.office!.staffCooldown).toEqual({})
  expect(importWorld(exportWorld(w))).toEqual(w)
  w.staff.push({ ...w.staff[0], id: 'other' })
  expect(() => importWorld(exportWorld(w))).toThrow()
  w.staff.pop()
  w.staff[0].lastSession = 2
  expect(() => importWorld(exportWorld(w))).toThrow()
})
