import type { MatchGoal, MatchReport } from './matchTypes'

interface Snapshot {
  goal: MatchGoal
  score: string
  margin: number
  trailed: boolean
}

function timeline(goals: MatchGoal[]): Snapshot[] {
  const totals = { home: 0, away: 0 }
  const behind = { home: false, away: false }
  return [...goals].sort((a, b) => a.minute - b.minute).map(goal => {
    const other = goal.side === 'home' ? 'away' : 'home'
    const margin = ++totals[goal.side] - totals[other]
    if (margin > 0) behind[other] = true
    return { goal, score: `${totals.home}–${totals.away}`, margin, trailed: behind[goal.side] }
  })
}

function significance(point: Snapshot, winner?: Snapshot) {
  if (point === winner) return { label: point.goal.isUser ? '打入制胜球' : '助攻制胜', weight: 6 }
  if (point.margin === 0) return { label: '扳平比分', weight: 5 }
  if (point.margin < 0) return { label: '缩小分差', weight: 1 }
  if (point.margin > 1) return { label: '扩大优势', weight: 2 }
  if (point.trailed) return { label: '反超比分', weight: 4 }
  return { label: point.score === '1–0' || point.score === '0–1' ? '打破僵局' : '再度领先', weight: 3 }
}

function decidingGoal(report: MatchReport, plays: Snapshot[]) {
  if (report.status !== 'final' || report.homeGoals === report.awayGoals) return
  const side=report.homeGoals>report.awayGoals?'home':'away'
  const conceded=Math.min(report.homeGoals,report.awayGoals)
  return plays.filter(point=>point.goal.side===side)[conceded]
}

/** 仅使用结构化进球。比分始终按主、客排序，同一分钟保留进球写入顺序。 */
export function matchImpact(report: MatchReport) {
  if (!report.userPlayed || !report.goals?.length) return
  if (report.goals.some(g => !Number.isInteger(g.minute) || g.minute < 0 || g.minute > 90)) return
  const plays = timeline(report.goals)
  if (plays.at(-1)?.score !== `${report.homeGoals}–${report.awayGoals}`) return
  const winner = decidingGoal(report, plays)
  const [best] = plays
    .filter(({ goal }) => goal.isUser || goal.isUserAssist)
    .map(point => ({ ...point, ...significance(point, winner) }))
    .sort((a, b) => b.weight - a.weight || b.goal.minute - a.goal.minute)
  if (!best) return
  const { goal, label, score } = best
  const kind = goal.isUser ? 'goal' as const : 'assist' as const
  return { minute: goal.minute, side: goal.side, kind, label, score }
}
