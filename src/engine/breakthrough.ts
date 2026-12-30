import { ATTR_KEYS, canInvestAttribute, INVEST_HARD_CAP, overall, roundAttr } from '../domain'
import type { MatchReport, Player, WorldState } from '../domain'

function development(level: number) {
  if (level < 60) return 1.65
  if (level < 72) return 1.16
  if (level < 80) return 0.91
  return 0.73
}

function improve(player: Player, amount: number) {
  for (const key of ATTR_KEYS) {
    if (!canInvestAttribute(key, player.position)) continue
    const value = player.attributes[key]
    if (value < INVEST_HARD_CAP) player.attributes[key] = Math.min(INVEST_HARD_CAP, roundAttr(value + amount))
  }
  player.potential = Math.max(player.potential, Math.min(96, overall(player) + 5))
}

function breakthrough(world: WorldState, factor: number, reason: string) {
  const p = world.players[world.playerId]
  const before = overall(p)
  if (p.age > 25 || before >= 85) return
  improve(p, factor * development(before))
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

export function trainingCycle(world: WorldState) {
  if (world.week % 4 || world.players[world.playerId].injury) return
  breakthrough(world, world.weekPlan.training === 'recovery' ? 0.84 : 1, '四周集训')
}

export function rewardControl(world: WorldState, report: MatchReport) {
  const decisive = report.keyMoments?.some(m => m.outcome?.success && m.sequence?.some(id => id.endsWith('!')))
  if (decisive && report.userPlayed) breakthrough(world, 0.35, '觉醒后赢下关键攻防')
}
