import { sequenceView, type KeyMoment, type MatchReport, type Player } from '../domain'

export function settleSpirit(report: MatchReport, m: KeyMoment, user: Player, done: boolean) {
  if (!m.sequence) return
  const view = sequenceView(m)!
  const next = nextDuel(report, m)
  const expired = done && view.active && (!next || !m.sequence.length)
  const state = expired ? 4 : view.spirit
  if (done && next) next.carry = state
  if (state !== 4) return
  const prev = sequenceView({ ...m, sequence: m.sequence.slice(0, -1) })!
  if (prev.spirit !== 4) user.fitness = Math.max(0, user.fitness - 4)
}

function nextDuel(report: MatchReport, m: KeyMoment) {
  return report.keyMoments?.find(item => item !== m && !item.outcome && item.sequence && item.duel?.field)?.duel?.field
}
