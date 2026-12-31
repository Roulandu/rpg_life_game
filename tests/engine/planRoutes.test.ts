import { expect, it } from 'vitest'
import { generateWorld } from '../../src/world'
import { autoResolveKeyMoments, careerAction, finalizeMatchday, finishAcademy, resolveKeyMoment } from '../../src/engine'
import { sequenceView, type Route, type WorldState } from '../../src/domain'
import { preparePlan, recordPitchStory } from '../../src/engine/pitchStory'
import { startUserMatch } from '../../src/engine/liveMatch'
import { selectionAdvice } from '../../src/engine/matchUser'
import { starterOptions, TEST_NOW } from '../fixtures/career'
import { importWorld, exportWorld } from '../../src/db'

function setup(position: 'ST' | 'GK' | 'CB' | 'CM', route: Route) {
  const w = generateWorld(starterOptions({ position }), TEST_NOW)
  finishAcademy(w, w.office!.rival!)
  const partner = w.clubs[w.clubId].squadIds.find(id => w.players[id].position === 'CB' && id !== w.playerId)!
  w.office!.pitch = { mode: 'manual', partner, club: w.clubId, tier: 'town', memories: [],
    trial: { path: ['seq:1:arc@40,20'], line: '弧线绕过门将', scored: true, success: true } }
  expect(careerAction(w, { type: 'gamePlan', route })).toBeTruthy()
  expect(careerAction(w, { type: 'gamePlan', route })).toBeNull()
  const f = Object.values(w.fixtures).find(x => [x.awayId, x.homeId].includes(w.clubId))!
  const r = startUserMatch(w, f)
  return { w, r, m: (r.keyMoments!.find(k => k.plan) ?? r.keyMoments!.find(k => k.sequence))! }
}

function finish(w: WorldState) {
  autoResolveKeyMoments(w)
  const r = finalizeMatchday(w)!
  expect(r.status).toBe('final')
  return r
}

it.each(['ST', 'CM', 'CB', 'GK'] as const)('战术改变实战选项，重载可续，守约和结果分开 %s', position => {
  const { w, r, m } = setup(position, 'solo')
  const plan = sequenceView(m)!.options.find(o => o.id.endsWith(':solo'))!
  expect(plan.labelZh).toContain('约定')
  for (const k of r.keyMoments!) {
    if (k.id === m.id) break
    resolveKeyMoment(w, k.id, k.defaultOptionId)
  }
  resolveKeyMoment(w, m.id, plan.id + '@0,0', { directed: true })
  const loaded = importWorld(exportWorld(w))
  const report = finish(loaded)
  const p = loaded.office!.pitch!
  expect(p.route).toBeUndefined()
  expect(p.memories[0].kept).toBe(true)
  expect(p.memories[0].success).toBe(m.outcome?.success ?? report.keyMoments!.find(k => k.id === m.id)!.outcome!.success)
  recordPitchStory(loaded, report)
  expect(p.memories).toHaveLength(1)
  expect(importWorld(exportWorld(loaded))).toEqual(loaded)
})

it('未同场时不强行接应，自动模拟也不判失约', () => {
  const { w, r, m } = setup('CM', 'link')
  w.office!.pitch!.partner = 'absent'
  delete m.plan
  preparePlan(w, r)
  expect(m.plan).toBeUndefined()
  finish(w)
  expect(w.office!.pitch!.route).toBe('link')
  expect(w.office!.pitch!.memories[0].kept).toBeUndefined()
})

it.each(['press', 'return', 'retry', 'break', 'bench', 'recover'] as const)('下一轮记得上一轮 %s', reaction => {
  const { w, r, m } = setup('ST', 'safe')
  const s = w.office!.pitch!
  const side = r.homeId === w.clubId ? 'home' : 'away'
  s.partner = r.lineups![side].find(p => !p.isUser && p.position !== 'GK')!.id
  const decision = sequenceView(m)!.options.find(o => o.id.endsWith(':safe'))!
  expect(decision).toBeTruthy()
  delete s.route
  delete m.plan
  r.status = 'final'
  r.keyMoments = [m]
  m.directed = true
  m.outcome = { goal: reaction === 'press', assist: false, success: reaction !== 'retry',
    optionId: 'attempt', textZh: '测试动作', ratingDelta: 0, moraleDelta: 0, coachDelta: 0 }
  Object.assign(r, { userPlayed: reaction !== 'bench', userStarted: reaction !== 'break',
    userRating: 9.4, userGoals: Number(reaction === 'press' || reaction === 'break'), userAssists: Number(reaction === 'return') })
  if (reaction === 'recover') w.players[w.playerId].injury = { kind: '伤停', daysLeft: 12, severity: 1 }
  const before = selectionAdvice(w).score
  recordPitchStory(w, r)
  expect(s.memories[0].reaction).toBe(reaction)
  preparePlan(w, r)
  if (reaction === 'press') expect(m.pressureRead).toBe(true)
  if (reaction === 'return') expect(m.plan).toBe('link')
  if (reaction === 'retry') expect(m.plan).toBe('safe')
  if (reaction === 'break') expect(selectionAdvice(w).score - before).toBeCloseTo(3)
})

it('中场斜插不会在防守时兑现，点普通斜塞也算守约', () => {
  const { w, r, m } = setup('CM', 'link')
  const s = w.office!.pitch!
  const side = r.homeId === w.clubId ? 'home' : 'away'
  s.partner = r.lineups![side].find(p => !p.isUser && p.position !== 'GK')!.id
  const attack = { ...m, kind: 'throughBall' as const }
  delete m.plan
  delete attack.plan
  m.kind = 'duel'
  r.keyMoments = [m, attack]
  preparePlan(w, r)
  expect(m.plan).toBeUndefined()
  expect(attack.plan).toBe('link')
  attack.sequence = ['seq:1:split']
  attack.directed = true
  r.status = 'final'
  recordPitchStory(w, r)
  expect(s.memories[0].kept).toBe(true)
})

it('第二场接应不会被当成新承诺反复结算', () => {
  const { w, r, m } = setup('ST', 'solo')
  delete w.office!.pitch!.route
  m.directed = true
  m.sequence = ['seq:1:solo']
  r.status = 'final'
  recordPitchStory(w, r)
  expect(w.office!.pitch!.memories[0].kept).toBeUndefined()
})

it('射正数至少覆盖门将的实际扑救与失球', () => {
  const { w, r } = setup('GK', 'safe')
  const side = r.homeId === w.clubId ? 'away' : 'home'
  for (const k of r.keyMoments!) k.roll = 0
  autoResolveKeyMoments(w)
  r.stats![side].shotsOnTarget = 0
  finish(w)
  const saves = r.keyMoments!.filter(k => k.kind === 'save' && k.outcome?.success)
  expect(saves.length).toBeGreaterThan(0)
  expect(r.stats![side].shotsOnTarget).toBeGreaterThanOrEqual(saves.length + r[side === 'home' ? 'homeGoals' : 'awayGoals'])
})

it('赛后选一次下场训练路线，刷新后进入实战，只可选择一次', () => {
  const { w, m } = setup('ST', 'solo')
  const r = finish(w)
  const p = w.office!.pitch!
  const action = { type: 'nextPlay', match: r.fixtureId, route: 'safe' } as const
  expect(careerAction(w, action)).toBeNull()
  delete p.route
  expect(careerAction(w, { ...action, match: 'expired' })).toBeNull()
  expect(careerAction(w, action)).toBeTruthy()
  expect(careerAction(w, { ...action, route: 'solo' })).toBeNull()
  const loaded = importWorld(exportWorld(w))
  expect(loaded.office!.pitch!.route).toBe('safe')
  delete m.plan
  preparePlan(loaded, r)
  expect(m.plan).toBe('safe')
})

async function rotationSetup() {
  const { w, r } = setup('ST', 'safe')
  const { determineUserSelection } = await import('../../src/engine/matchUser')
  const { createRng } = await import('../../src/lib')
  const p = w.players[w.playerId]
  p.seasonStats.appearances = 1
  p.fitness = 90
  for (const key of Object.keys(p.attributes) as (keyof typeof p.attributes)[]) p.attributes[key] = 10
  const select = () => determineUserSelection(w, w.clubs[w.clubId], createRng(11))
  return { w, r, p, select }
}

it('状态良好的替补一球一助后即使存在巨大能力差也获得轮换复评，受伤时不出场', async () => {
  const { w, r, p, select } = await rotationSetup()
  Object.assign(r, { status: 'final', userPlayed: true, userStarted: false, userGoals: 1, userAssists: 1, userRating: 9.9 })
  recordPitchStory(w, r)
  expect(selectionAdvice(w).role).toBe('轮换机会')
  expect(select().minutes).toBeGreaterThan(0)
  expect(select().started).toBe(false)
  p.injury = { kind: '拉伤', daysLeft: 4, severity: 1 }
  expect(select().minutes).toBe(0)
})

it('豪门替补首秀有助攻，赛后重练后在下一次落选后仍有复评机会', async () => {
  const { w, r, select } = await rotationSetup()
  Object.assign(r, { status: 'final', userPlayed: true, userStarted: false, userGoals: 0, userAssists: 1, userRating: 6.4 })
  delete w.office!.pitch!.route
  recordPitchStory(w, r)
  expect(careerAction(w, { type: 'nextPlay', route: 'safe', match: r.fixtureId })).toBeTruthy()
  expect(select().minutes).toBe(0)
  recordPitchStory(w, { ...r, fixtureId: 'waiting', userPlayed: false, userAssists: 0, keyMoments: [] })
  expect(select().minutes).toBeGreaterThan(0)
  expect(select().started).toBe(false)
})

it('回归: 豪门首秀替补一球 6.7 分，下一场给时间，不保证首发', async () => {
  const { w, r, p, select } = await rotationSetup()
  Object.assign(r, { status: 'final', userPlayed: true, userStarted: false, userGoals: 1, userAssists: 0, userRating: 6.7 })
  recordPitchStory(w, r)
  expect(w.office!.pitch!.memories[0].response).toContain('轮换')
  expect(select()).toMatchObject({ started: false, minutes: expect.any(Number) })
  expect(select().minutes).toBeGreaterThanOrEqual(15)
  p.fitness = 44
  expect(select().minutes).toEqual(0)
  p.fitness = 90
  recordPitchStory(w, { ...r, fixtureId: 'next-appearance', userGoals: 0 })
  expect(select().minutes).toEqual(0)
})

it('落选后队内加试必须亲自读对两次球路，旧题、重复、伤停都不能领奖', async () => {
  const { w, r, p, select } = await rotationSetup()
  Object.assign(r, { status: 'final', userPlayed: false, userStarted: false, keyMoments: [] })
  recordPitchStory(w, r)
  const { audition } = await import('../../src/domain')
  const tasks = audition(w)!
  const reads = tasks.map(t => t.open)
  const action = { type: 'earnMinutes', match: r.fixtureId, reads } as const
  expect(careerAction(w, { ...action, reads: reads.map(x => (x + 1) % 3) })).toBeNull()
  expect(careerAction(w, { ...action, match: 'old' })).toBeNull()
  expect(careerAction(w, { ...action, reads: [1] })).toBeNull()
  p.injury = { kind: '扭伤', daysLeft: 8, severity: 1 }
  expect(careerAction(w, action)).toBeNull()
  p.injury = null
  expect(select().minutes).toBe(0)
  expect(careerAction(w, action)).toContain('轮换')
  expect(select().minutes).toBeGreaterThan(0)
  expect(careerAction(w, action)).toBeNull()
  expect(audition(w)).toBeUndefined()
})


it('只剩解围时合围约定顺延到可亲自迎击的回合',()=>{
  const {w,r,m}=setup('CB','link')
  r.keyMoments=[{...m,id:'km:lanes:exit:craft:rushline:tempo:finish:wing:2',kind:'clearance',plan:undefined,sequence:[]}]
  preparePlan(w,r)
  expect(r.keyMoments[0].plan).toBeUndefined()
  expect(w.office!.pitch!.route).toBe('link')
})
