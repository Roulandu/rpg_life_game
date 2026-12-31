import { grantExp } from './growth'
import { defenseCredit, INVEST_FIRST_COST, moveById, overall, positionGroup, round1, type KeyMoment, type MatchReport, type Player, type WorldState } from '../domain'

const roles = { GK: '关键扑救', DEF: '拦截解围', MID: '创造机会', FWD: '终结进攻' }

function contributes(role: keyof typeof roles, m: KeyMoment) {
  if (role === 'GK') return m.kind === 'save' && defenseCredit(m)?.won
  if (role === 'DEF') return m.kind !== 'save' && defenseCredit(m)?.won
  if (!m.outcome?.success) return false
  if (role === 'MID') return m.outcome.assist || ['throughBall', 'cross'].includes(m.kind)
  return m.outcome.goal
}

export function roleCredit(p: Player, report: MatchReport) {
  const role = positionGroup(p.position)
  const count = (report.keyMoments ?? []).filter(m => contributes(role, m)).length
  return { role: roles[role] + ' × ' + count, bonus: Math.min(0.6, round1(count * 0.2)) }
}

export function growthBefore(p: Player) {
  return { exp: p.lifetimeExp, score: overall(p), moves: new Map(p.moves?.map(m => [m.moveId, { ...m }])) }
}

type Before = ReturnType<typeof growthBefore>

function moveChanges(p: Player, before: Before) {
  const changes: string[] = []
  for (const m of p.moves ?? []) {
    const prev = before.moves.get(m.moveId) ?? { level: 0, progress: 0 }
    const label = moveById(m.moveId)?.nameZh
    if (!label || (prev.level === m.level && prev.progress === m.progress)) continue
    const gain = m.level > prev.level ? '进化至 ' + m.level + ' 级' : '修炼 +' + (m.progress - prev.progress) + ' 格'
    changes.push(label + ' · ' + gain)
  }
  return changes
}

export function recordGrowth(w: WorldState, report: MatchReport, before: Before) {
  const g = w.office?.growth
  if (!report.userPlayed || !g || g.last?.fixture === report.fixtureId) return
  const p = w.players[w.playerId]
  const credit = roleCredit(p, report)
  const highlight = (report.userRating ?? 0) >= 7.5 && credit.bonus > 0
  const starred = highlight && g.stars < 3
  if (starred) g.stars++
  const changes = moveChanges(p, before)
  if (!g.last && w.eventOnceUsed.includes('academy:firstLesson')) {
    const gain = grantExp(w, INVEST_FIRST_COST, 'event')
    changes.unshift('青训首秀 · +' + gain + ' 经验')
  }
  g.last = { fixture: report.fixtureId, ...credit, exp: p.lifetimeExp - before.exp,
    changes, starred, before: before.score, after: overall(p) }
}
