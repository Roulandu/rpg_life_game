import { behaviorGuide, behaviorKeys, clamp, traitLevel } from '../domain'
import type { Behavior, BehaviorKey, KeyMoment, KeyMomentOption, MatchReport, WorldState } from '../domain'
import { adjustRoleTrust } from './relationships'

type Signals = Partial<Record<BehaviorKey, string>>

function major(world: WorldState, report: MatchReport) {
  const id = world.fixtures[report.fixtureId]?.competitionId ?? ''
  return id.startsWith('cup:') || id === 'national' || id === 'continental' || report.week >= world.totalWeeks - 2
}

function inBox(m: KeyMoment) {
  return m.kind === 'bigChance' || m.kind === 'oneOnOne' || m.sequence?.at(-1)?.endsWith(':rebound')
}

function actions(m: KeyMoment) {
  const id = m.outcome?.optionId
  const choice = m.options.find(o => o.id === id)
  const sequence = m.sequence?.map(s => s.split(':')[2]) ?? []
  const shot = choice?.goalOnSuccess || id === 'carry' || sequence.some(s => ['dribble', 'shoot'].includes(s))
  const pass = choice?.assistOnSuccess || ['simple', 'backPass', 'safeCross'].includes(id ?? '') ||
    sequence.some(s => ['combine', 'launch', 'square', 'layoff'].includes(s))
  return { shot: Number(!!shot && m.kind !== 'penalty'), pass: Number(!!pass) }
}

function attackingSignals(moments: KeyMoment[], signals: Signals) {
  const plays = moments.map(actions)
  const shots = plays.reduce((n, p) => n + p.shot, 0)
  const passes = plays.reduce((n, p) => n + p.pass, 0)
  if (shots >= 2 && shots > passes) signals.solo = '主动单干 ' + shots + ' 次'
  if (passes >= 2 && passes > shots) signals.creator = '组织进攻 ' + passes + ' 次'
  if (moments.some(m => m.outcome?.goal && inBox(m))) signals.fox = '门前机会破门'
}

function rallied(world: WorldState, report: MatchReport) {
  const side = report.homeId === world.clubId ? 'home' : 'away'
  let net = 0
  let helped = false
  for (const goal of report.goals) {
    if (net < 0 && goal.side === side && (goal.isUser || goal.isUserAssist)) helped = true
    net += goal.side === side ? 1 : -1
  }
  return helped && net >= 0
}

function signalsOf(world: WorldState, report: MatchReport, injured: boolean) {
  const signals: Signals = {}
  const moments = report.keyMoments ?? []
  attackingSignals(moments, signals)
  const goals = report.goals.filter(g => g.isUser || g.isUserAssist)
  if (goals.length && major(world, report)) signals.big = '关键战参与进球'
  const late = goals.find(g => g.minute >= 80)
  if (late) signals.late = '第 ' + late.minute + ' 分钟参与进球'
  if (injured) signals.fragile = '比赛伤退'
  const stops = moments.filter(m => ['duel', 'save', 'clearance', 'headerDuel'].includes(m.kind) && m.outcome?.success)
  if (report.userAssists) signals.leader = '助攻队友破门'
  else if (stops.length >= 2) signals.leader = '多次成功防守'
  if (rallied(world, report)) signals.rally = '落后时参与进球并扳回局面'
  return signals
}

function change(key: BehaviorKey, signals: Signals, game: number) {
  if (signals[key]) return key === 'fragile' ? 6 : 3
  if (key === 'creator' && signals.solo) return -3
  if (key === 'solo' && signals.creator) return -3
  return game % 3 === 0 ? -1 : 0
}

function switchStyle(b: Behavior, signals: Signals) {
  const key = signals.solo ? 'solo' : 'creator'
  if (!signals[key] || !traitLevel(b, key)) return
  const other = key === 'solo' ? 'creator' : 'solo'
  b.points[other] = 0
  if (b.identity === other) {
    b.changes.unshift(behaviorGuide[other][0] + ' → ' + behaviorGuide[key][0])
  }
  b.identity = key
}

function afterEffects(world: WorldState, b: Behavior, signals: Signals) {
  const trust = (signals.leader ? traitLevel(b, 'leader') : 0) - (signals.solo ? traitLevel(b, 'solo') : 0)
  if (trust) adjustRoleTrust(world, 'teammate', trust)
  if (signals.rally) adjustRoleTrust(world, 'coach', traitLevel(b, 'rally'))
}

export function recordBehavior(world: WorldState, report: MatchReport, injured: boolean) {
  const b = world.office?.behavior
  const id = report.season + ':' + report.fixtureId
  if (!b || !report.userPlayed || report.status !== 'final' || b.last === id) return
  const signals = signalsOf(world, report, injured)
  afterEffects(world, b, signals)
  b.appearances++
  b.last = id
  const date = report.season + ' 第' + report.week + '周 · '
  const before = { ...b.points }
  for (const key of behaviorKeys) {
    b.points[key] = clamp(before[key] + change(key, signals, b.appearances), 0, 18)
    if (signals[key]) b.evidence[key] = date + signals[key]
  }
  switchStyle(b, signals)
  for (const key of behaviorKeys) {
    const level = traitLevel(b, key)
    const old = Math.floor(before[key] / 6)
    if (level === old) continue
    b.changes.unshift(date + behaviorGuide[key][0] + ' ' + old + ' → ' + level + ' 级')
  }
  b.changes.length = Math.min(6, b.changes.length)
}

function bonuses(m: KeyMoment, o: KeyMomentOption, important: boolean) {
  const effects: [BehaviorKey, number][] = []
  if (!o.goalOnSuccess && !o.assistOnSuccess) return effects
  if (important) effects.push(['big', 2])
  if (m.minute >= 80) effects.push(['late', 2])
  if (o.goalOnSuccess && inBox(m)) effects.push(['fox', 3])
  if (o.goalOnSuccess) effects.push(['solo', 2])
  if (o.assistOnSuccess) effects.push(['creator', 3])
  return effects
}

function boost(b: Behavior, m: KeyMoment, o: KeyMomentOption, important: boolean) {
  for (const [key, value] of bonuses(m, o, important)) {
    const points = traitLevel(b, key) * value
    if (!points || o.successChance >= 0.97) continue
    const next = Math.min(0.97, Math.round((o.successChance + points / 100) * 1000) / 1000)
    const delta = Math.round((next - o.successChance) * 1000) / 10
    const term = behaviorGuide[key][0] + ' +' + delta + '%'
    o.successBasisZh = [o.successBasisZh, term].filter(Boolean).join('、')
    o.successChance = next
  }
}

export function applyBehavior(world: WorldState, report: MatchReport) {
  const b = world.office?.behavior
  if (!b?.appearances) return
  const important = major(world, report)
  for (const m of report.keyMoments ?? []) {
    for (const option of m.options) boost(b, m, option, important)
    m.defaultOptionId = [...m.options].sort((a, z) => z.successChance - a.successChance)[0].id
  }
}
