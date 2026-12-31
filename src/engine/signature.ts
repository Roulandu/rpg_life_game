import { signatureStage, displayName, moveById, moveLevelOf, signatureMoves, signatureName, signaturePupils } from '../domain'
import type { CareerAction, KeyMoment, KeyMomentKind, MatchReport, Player, Signature, WorldState } from '../domain'

type Create = Extract<CareerAction, { type: 'designSignature' }>

export function designSignature(w: WorldState, { name, first, second }: Create) {
  const book = w.office?.signature
  if (!book || book.design || !signatureName(name) || first === second) return null
  const held = signatureMoves(w.players[w.playerId]).map(m => m.id)
  if (!held.includes(first) || !held.includes(second)) return null
  book.design = {
    name, first, second, season: w.season, week: w.week,
    uses: 0, successes: 0, goals: 0, recent: [], students: [],
  }
  return '创成招牌绝技「' + name + '」，下场比赛起生效。'
}

export function teachSignature(w: WorldState, id: string) {
  const pupil = signaturePupils(w).find(p => p.id === id)
  const d = w.office?.signature?.design
  if (!pupil || !d) return null
  const moves = pupil.moves ??= []
  for (const moveId of [d.first, d.second]) {
    const known = moves.find(m => m.moveId === moveId)
    if (known) known.level = Math.max(known.level, 1)
    else moves.push({ moveId, level: 1, progress: 0 })
  }
  const name = displayName(pupil)
  d.students.unshift({ id, name, club: w.clubId, season: w.season, week: w.week })
  return '将「' + d.name + '」的两招传给了' + name + '。'
}

export function signatureBonus(p: Player, d: Signature | undefined, kind: KeyMomentKind, option: string) {
  if (!d) return []
  const target = kind + ':' + option
  if (![d.first, d.second].some(id => moveById(id)?.targets.includes(target))) return []
  const level = Math.min(moveLevelOf(p, d.first), moveLevelOf(p, d.second))
  if (level < 1 || level > 3) return []
  const strength = level + signatureStage(p, d)
  return [{ text: '招牌「' + d.name + '」 +' + strength + '%', delta: strength / 100 }]
}

export function recordSignature(w: WorldState, report: MatchReport, m: KeyMoment) {
  const d = w.office?.signature?.design
  const result = m.outcome
  if (!d || !result) return
  const entry = {
    season: w.season, week: w.week, minute: m.minute, fixture: report.fixtureId,
    option: result.optionId, success: result.success, goal: result.goal,
  }
  d.debut ??= entry
  d.uses++
  if (result.success) {
    d.breakthrough ??= entry
    d.successes++
  }
  if (result.goal) d.goals++
  d.recent.unshift(entry)
  if (d.recent.length > 20) d.recent.pop()
}
