import { ATTR_KEYS, canInvestAttribute, controlWindow, parseTouch, touchTarget, INVEST_HARD_CAP, overall, roundAttr } from '../domain'
import type { KeyMoment, MatchReport, Player, WorldState } from '../domain'

function development(level: number) {
  if (level < 60) return 1.53
  if (level < 68) return 1.04
  if (level < 75) return 0.83
  if (level < 81) return 0.73
  return level < 85 ? 0.65 : 0.12
}

function improve(player: Player, amount: number) {
  for (const key of ATTR_KEYS) {
    if (!canInvestAttribute(key, player.position)) continue
    const value = player.attributes[key]
    const room = INVEST_HARD_CAP - value
    if (room > 0) player.attributes[key] = roundAttr(value + Math.min(room, amount * Math.min(1, room / 5)))
  }
  player.potential = Math.max(player.potential, Math.min(96, overall(player) + 5))
}

function breakthrough(world: WorldState, amount: number, reason: string) {
  const p = world.players[world.playerId]
  const before = overall(p)
  if (p.age > 25 || before >= 95) return
  // 青年期先打基础，早熟球员尚需成年比赛积累。
  const readiness = p.age === 17 && before >= 65 ? 0.68 : 1
  improve(p, amount * readiness)
  const score = overall(p)
  const milestone = [60, 75, 85].find(n => before < n && score >= n)
  if (!milestone) return
  const title = milestone === 85 ? '世界级球员' : milestone === 75 ? '跻身优秀球员' : '崭露头角'
  world.news.unshift({
    id: 'news:breakthrough:' + world.playerId + ':' + world.season + ':' + world.week + ':' + milestone,
    kind: 'club', season: world.season, week: world.week, day: world.day,
    title: '能力突破 · ' + title, body: reason + '让你的综合能力从 ' + before + ' 提升到 ' + score + '。训练潜力同步解锁。',
  })
}

function catchUp(age: number, level: number) {
  if (age >= 21 && level < 85) return 1.3
  if (age >= 20 && level < 81) return 1.2
  return age >= 19 && level < 75 ? 1.12 : 1
}

export function trainingCycle(world: WorldState) {
  if (world.week % 4 || world.players[world.playerId].injury) return
  const factor = world.weekPlan.training === 'recovery' ? 0.88 : 1
  const p = world.players[world.playerId]
  const level = overall(p)
  breakthrough(world, factor * development(level) * catchUp(p.age, level), '四周集训')
}

function accuracy(m: KeyMoment, id: string) {
  const aim = parseTouch(id)
  if (!aim) return 0
  const key = id.split('@')[0]
  const { x, y } = touchTarget(m, key)
  if (Math.hypot(aim.x - x, aim.y - y) > 5) return 0.04
  if (!aim.advanced) return aim.awake ? 0.85 : 0.1
  const w = controlWindow(m, key)
  const gap = Math.max(Math.abs(w.power - aim.power), Math.abs(w.timing - aim.timing), Math.abs(w.curve - aim.curve))
  return gap <= 8 ? 1 : 0.1
}

export function controlCredit(m: KeyMoment) {
  if (!m.outcome?.success) return 0
  return Math.max(0, ...(m.sequence ?? []).map(id => accuracy(m, id)))
}

function controlGain(score: number) {
  if (score < 69) return 0.43
  if (score < 78) return 0.28
  if (score < 85) return 0.2
  return score < 91 ? 0.145 : 0.095
}

export function rewardControl(world: WorldState, report: MatchReport) {
  if (!report.userPlayed || report.status !== 'final' || world.fixtures[report.fixtureId]?.report !== report) return
  if (world.office?.chronicle?.games.some(g => g.fixture === report.fixtureId && g.season === report.season)) return
  const credit = Math.max(0, ...(report.keyMoments ?? []).map(controlCredit))
  if (credit) breakthrough(world, credit * controlGain(overall(world.players[world.playerId])), '手操赢下关键攻防')
}
