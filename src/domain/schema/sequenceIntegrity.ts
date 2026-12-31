import { aimedOption, plans } from '../pitchStory'
import { styleSchema } from '../mastery'
import { gifts } from '../duel'
import type { KeyMoment, MatchReport } from '../matchTypes'
import { sequenceSlots, sequenceView } from '../sequence'

function validField(m: KeyMoment) {
  const f = m.duel?.field
  if (!f) return true
  if (f.style && !styleSchema.safeParse(f.style).success) return false
  const stats = [f.fitness, f.keeper, f.pressure]
  return ['FWD', 'MID', 'DEF', 'GK'].includes(f.role) && typeof f.technique === 'boolean' &&
    Number.isInteger(f.carry) && f.carry >= 0 && f.carry <= 4 &&
    stats.every(n => Number.isFinite(n) && n >= 0 && n <= 100)
}

function validDuel({ duel }: KeyMoment) {
  if (duel === undefined) return true
  if (!duel || !Object.hasOwn(gifts, duel.gift)) return false
  return [duel.ice, duel.shield, duel.burst, duel.vision].every(n => Number.isFinite(n) && n >= 0 && n <= 100)
}

function validInputs(m: KeyMoment) {
  if (!validField(m) || !validDuel(m) || !Array.isArray(m.sequence) || !m.sequence.every(id => typeof id === 'string')) return false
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
  const result = m.outcome
  if (!result) return true
  const id = result.optionId
  if (typeof id !== 'string' || id.startsWith('seq:')) return false
  if (!id.includes('@')) return true
  const option = aimedOption(m, id)
  if (!option) return false
  const success = option.successChance === 1 || m.roll < option.successChance
  return result.success === success && result.goal === (success && !!option.goalOnSuccess) &&
    result.assist === (success && !!option.assistOnSuccess)
}

export function validSequences(report?: MatchReport | null) {
  if (!report?.keyMoments) return true
  if (!Array.isArray(report.keyMoments)) return false
  if (report.keyMoments.some(m => m.plan !== undefined && !Object.hasOwn(plans, m.plan))) return false
  const slots = sequenceSlots(report)
  if (!validCarry(slots)) return false
  return report.keyMoments.every(m => m.sequence === undefined
    ? ordinary(m)
    : slots.includes(m) && validPath(m, report))
}

function validCarry(slots: KeyMoment[]) {
  if (slots[0]?.duel?.field?.carry) return false
  const second = slots[1]?.duel?.field
  if (second && second.carry !== (slots[0].outcome ? sequenceView(slots[0])?.spirit ?? 0 : 0)) return false
  return true
}
