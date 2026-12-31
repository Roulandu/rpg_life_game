import { expect, it } from 'vitest'
import { generateWorld } from '../../src/world'
import { careerAction, finishAcademy } from '../../src/engine'
import { startUserMatch } from '../../src/engine/liveMatch'
import { findAction } from '../../src/engine/sequence'
import { keepAppointment, reviewPromises } from '../../src/engine/socialStory'
import { connection } from '../../src/engine/contactMemory'
import { buildEventScope, scopeMatches } from '../../src/engine/eventCondition'
import { TEST_NOW, starterOptions } from '../fixtures/career'
import events from '../../data/events/legacy.json'

function kickoff(position: 'GK' | 'CM' | 'CB' | 'ST' = 'CM') {
  const w = generateWorld(starterOptions({ position }), TEST_NOW)
  finishAcademy(w, w.office!.rival!)
  const f = Object.values(w.fixtures).find(x => [x.awayId, x.homeId].includes(w.clubId))!
  return { w, f }
}

it('门将不参与常规前场头球，手操模式能保存', () => {
  const { w, f } = kickoff('GK')
  const m = startUserMatch(w, f)
  expect(m.keyMoments!.some(k => k.kind === 'headerDuel')).toBe(false)
  expect(careerAction(w, { type: 'controlMode', mode: 'manual' })).toBeTruthy()
  expect(w.office!.pitch?.mode).toBe('manual')
})

it('勺子点球和任意球允许瞄准，越界输入无效', () => {
  const { w, f } = kickoff()
  const m = startUserMatch(w, f)
  for (const kind of ['penalty', 'freeKick']) {
    const k = m.keyMoments!.find(k => k.kind === kind)!
    const id = k.options.find(o => o.labelZh.includes('勺子'))?.id ?? k.options[0].id
    expect(findAction(k, id + '@39,18,78,55,50')).toBeTruthy()
    expect(findAction(k, id + '@120,2')).toBeUndefined()
  }
})

it('伤停不触发落选，不因延期扣信任或加练刷奖励', () => {
  const { w, f } = kickoff()
  const user = w.players[w.playerId]
  const peer = Object.values(w.relationships).find(p => p.role === 'teammate')!
  const bond = connection(w, peer)
  bond.due = w.season * w.totalWeeks + w.week
  const trust = peer.trust
  user.injury = { kind: '拉伤', daysLeft: 10, severity: 1 }
  const scope = buildEventScope(w, startUserMatch(w, f))
  const event = events.find(e => e.id === 'bench_frustration')!
  expect(scopeMatches(scope, event.when as Parameters<typeof scopeMatches>[1])).toBe(false)
  expect(keepAppointment(w, peer)).toContain('录像')
  reviewPromises(w)
  expect(peer.trust).toEqual(trust)
  expect(bond.due).toBeGreaterThan(w.season * w.totalWeeks + w.week)
})

import { outcomeText } from '../../src/engine/keyMomentNarrative'
import { academyTrial } from '../../src/domain'

it('防守头球明确解围方向，避免套用进攻描述', () => {
  const m = academyTrial(1, 'shield', true)
  m.kind = 'headerDuel'
  expect(outcomeText(m, { ...m.options[0], id: 'clearHeader@31,57' }, true, '林远')).toContain('顶出禁区')
})

it('回归: 扑救失败但没进球时说清结果，不能臆断起跳慢', () => {
  const m = academyTrial(0, 'shield', true)
  m.kind = 'save'
  const line = outcomeText(m, m.options[0], false, '林远')
  expect(line).not.toContain('慢了')
  expect(line).toContain('偏出')
})

it('中后卫以保护禁区为主，门将首轮预判启用新判定', () => {
  const { w, f } = kickoff('CB')
  const r = startUserMatch(w, f)
  expect(r.keyMoments!.every(k => ['duel', 'headerDuel', 'clearance'].includes(k.kind))).toBe(true)
  const keeper = kickoff('GK')
  const saves = startUserMatch(keeper.w, keeper.f).keyMoments!.filter(k => k.kind === 'save')
  expect(saves[0].id).toMatch(/^km:defense:/)
})


it('门将首秀同一场不连续重复近射，至少两种不同来球', () => {
  const { w, f } = kickoff('GK')
  const saves = startUserMatch(w, f).keyMoments!.filter(k => k.kind === 'save')
  expect(new Set(saves.map(m => m.titleZh)).size).toBeGreaterThanOrEqual(2)
  expect(saves.some(m => /单刀|传中/.test(m.promptZh))).toBe(true)
})
