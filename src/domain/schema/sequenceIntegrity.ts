import { gifts } from '../duel'
import type { KeyMoment, MatchReport } from '../matchTypes'
import { sequenceSlots, sequenceView } from '../sequence'

function validDuel({ duel }: KeyMoment) {
  if (duel === undefined) return true
  if (!duel || !Object.hasOwn(gifts, duel.gift)) return false
  return [duel.ice, duel.shield, duel.burst, duel.vision].every(n => Number.isFinite(n) && n >= 0 && n <= 100)
}

function validInputs(m: KeyMoment) {
  if (!validDuel(m) || !Array.isArray(m.sequence) || !m.sequence.every(id => typeof id === 'string')) return false
  if (m.sequence.length > 4) return false
  if (!Number.isFinite(m.roll) || m.roll < 0 || m.roll > 1) return false
  if (!Array.isArray(m.options) || !m.options.length) return false
  return m.options.every(o => Number.isFinite(o?.successChance) && o.successChance >= 0 && o.successChance <= 1)
}

function validPending(m: KeyMoment, report: MatchReport) {
  return !m.outcome && report.status === 'live' && report.currentMinute === m.minute &&
    report.keyMoments?.find(item => !item.outcome) === m
}

function validPath(m: KeyMoment, report: MatchReport) {
  if (!validInputs(m)) return false
  if (!m.sequence!.length) return ordinary(m)
  const view = sequenceView(m)
  if (!view?.last) return false
  if (view.stage !== 'done') return validPending(m, report)
  const { option, success } = view.last
  return m.outcome?.optionId === option.id && m.outcome.success === success &&
    m.outcome.goal === (success && !!option.goalOnSuccess) &&
    m.outcome.assist === (success && !!option.assistOnSuccess)
}

function ordinary(m: KeyMoment) {
  return !m.outcome?.optionId?.startsWith('seq:')
}

export function validSequences(report?: MatchReport | null) {
  if (!report?.keyMoments) return true
  if (!Array.isArray(report.keyMoments)) return false
  const slots = sequenceSlots(report)
  return report.keyMoments.every(m => m.sequence === undefined
    ? ordinary(m)
    : slots.includes(m) && validPath(m, report))
}
