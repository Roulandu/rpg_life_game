import { expect, it, vi } from 'vitest'
import { exportWorld, importWorld, loadWorld } from '../../src/db'
import type { WorldState } from '../../src/domain'
import { careerAction, hireStaff, playDay, resolveEvent, staffCandidatesOf } from '../../src/engine'
import { formatDayLabel, formatMoneyShort } from '../../src/lib'
import { callStructuredTool } from '../../src/llm/client'
import { useGameStore } from '../../src/store/gameStore'
import { readyWorld } from '../fixtures/matchday'
import { clearStore } from '../fixtures/storeHarness'

vi.mock('../../src/platform/keyStore', async original => ({
  ...await original<typeof import('../../src/platform/keyStore')>(),
  getLoadedApiKey: () => 'fixture',
}))
vi.mock('../../src/llm/client', async original => ({
  ...await original<typeof import('../../src/llm/client')>(),
  callStructuredTool: vi.fn(),
}))

function start(mode: 'template' | 'llm') {
  const w = readyWorld(42)
  w.finance.balance = 5_000_000
  Object.assign(w.settings, { aiMode: mode, narrativeDensity: 'standard' })
  const doctor = staffCandidatesOf(w).find(c => c.role === 'doctor')!
  expect(hireStaff(w, doctor.id).ok).toBe(true)
  expect(careerAction(w, { type: 'sponsor' })).toBeTruthy()
  expect(careerAction(w, { type: 'buyAsset', id: 'apartment' })).toBeTruthy()
  expect(careerAction(w, { type: 'interview', id: 'provocative' })).toBeTruthy()
  return w
}

function schedule(w: WorldState) {
  const staff = w.staff[0]
  const family = Object.values(w.relationships).find(r => r.role === 'family')!
  w.weekPlan.extra = w.week === 4 ? 'family' : 'none'
  if (w.week === 2 || w.week === 3) {
    const trust = family.trust
    expect(careerAction(w, { type: 'visit', id: family.id })).toContain(w.week === 2 ? '约定' : '兑现')
    if (w.week === 3) expect(family.trust).toBeGreaterThan(trust)
  }
  if (w.week === 5) {
    const flat = w.finance.personalAssets![0]
    expect(flat.value).toBeGreaterThan(300000)
    expect(careerAction(w, { type: 'sellAsset', id: flat.id })).toBeTruthy()
    expect(w.finance.personalAssets).toEqual([])
  }
  if (w.week === 9) expect(careerAction(w, { type: 'staffSession', id: staff.id })).toBeTruthy()
  if (w.week === 20) expect(careerAction(w, { type: 'retain', id: staff.id })).toBeTruthy()
  if (!w.office!.sponsor!.fulfilled) expect(careerAction(w, { type: 'brandVisit' })).toBeTruthy()
  if (w.week === 37) expect(careerAction(w, { type: 'renewSponsor' })).toBeTruthy()
}

function day(w: WorldState, choices: string[]) {
  const result = playDay(w, { autoResolve: true })
  for (const e of Object.values(w.events)) {
    if (e.status !== 'open' || !/^off_(family|press)(_return)?$/.test(e.templateId)) continue
    const choice = e.templateId.endsWith('_return') ? 'finish' : 'accept'
    expect(resolveEvent(w, e.id, choice)?.status).toBe('resolved')
    choices.push(e.templateId)
  }
  expect(w.finance.balance).toBeGreaterThanOrEqual(0)
  expect(w.finance.debt).toBeGreaterThanOrEqual(0)
  return result
}

async function runWeek(w: WorldState, choices: string[]) {
  const { season, week } = w
  schedule(w)
  for (let d = 1; d < 7; d++) day(w, choices)
  const { match, event, seasonTransition, live } = day(w, choices)
  useGameStore.setState({ world: w, saveId: w.settings.aiMode })
  await useGameStore.getState().narrateTurn({
    world: w, seasonPlayed: season, weekPlayed: week, match, event, seasonTransition, live,
  })
  const { world, aiError, error } = useGameStore.getState()
  expect(error ?? aiError).toBeNull()
  if (w.settings.aiMode === 'llm') {
    expect(world!.aiNarrative).toMatchObject({ season, week, headline: '本周回顾' })
    expect(world!.aiUsage?.calls).toBe(week)
    const prompt = vi.mocked(callStructuredTool).mock.calls[week - 1][0].user
    expect(prompt).toContain('【回顾截止】' + season + ' 赛季 ' + formatDayLabel(season, week, 7))
    expect(prompt).toContain('【结算后状态】' + w.season + ' 赛季')
    expect(prompt).toContain('【时间】' + formatDayLabel(w.season, w.week, w.day))
    expect(prompt).toContain('【财务】余额 ' + formatMoneyShort(w.finance.balance))
  } else expect(world!.aiNarrative).toBeFalsy()
  const save = exportWorld(world!)
  expect(new TextEncoder().encode(save).length).toBeLessThan(5_000_000)
  return week === 19 || week === 38 ? importWorld(save) : world!
}

function facts(w: WorldState) {
  const { aiNarrative: _text, aiUsage: _usage, updatedAt: _time, settings, ...game } = w
  return JSON.stringify({ ...game, settings: { ...settings, aiMode: undefined } })
}

it('M5.5 同季场外选择在离线与每周模型叙事下逐周结算一致', async () => {
  await clearStore()
  vi.mocked(callStructuredTool).mockResolvedValue({
    input: { headlineZh: '本周回顾', narrativeZh: '赛场内外，你为自己的选择负责。' },
    usage: { promptTokens: 100, completionTokens: 20 }, model: 'fixture', text: '',
  })
  let local = start('template')
  let online = start('llm')
  const season = local.season
  const rate = local.office!.sponsor!.weekly
  const choices: string[] = []
  const aiChoices: string[] = []
  for (let week = 1; week <= 38; week++) {
    local = await runWeek(local, choices)
    expect(callStructuredTool).toHaveBeenCalledTimes(week - 1)
    online = await runWeek(online, aiChoices)
    expect(callStructuredTool).toHaveBeenCalledTimes(week)
    expect(facts(local) === facts(online), '第 ' + week + ' 周游戏事实').toBe(true)
  }
  expect(choices).toEqual(['off_press', 'off_press_return', 'off_family', 'off_family_return'])
  expect(aiChoices).toEqual(choices)
  expect(local.season).toBe(season + 1)
  expect(local.staff[0].serviceWeeks).toBe(38)
  expect(local.office!.sponsor).toMatchObject({ misses: 0, due: 4, weekly: Math.round(rate * 1.1) })
  expect(facts((await loadWorld('llm'))!) === facts(local)).toBe(true)
}, 90_000)