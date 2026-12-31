import { z } from 'zod'
import type { Club, WorldState } from './types'
import type { KeyMoment, KeyMomentOption } from './matchTypes'

const count = z.number().int().min(0).max(90)
export const scoutingSchema = z.array(z.object({
  match: z.string().min(1).max(180), shots: count, passes: count,
}).strict()).max(5).refine(rows => new Set(rows.map(r => r.match)).size === rows.length)

const pressure = { highPress: 10, possession: 8, counter: 8, direct: 6 }

export function scoutReport(w: WorldState, opponent?: Club) {
  const samples = w.office?.scouting ?? []
  const games = samples.length
  const shots = samples.reduce((sum, row) => sum + row.shots, 0)
  const passes = samples.reduce((sum, row) => sum + row.passes, 0)
  const enough = games >= 2 && Math.abs(shots - passes) >= 3
  const shift = enough && opponent ? Math.sign(passes - shots) * pressure[opponent.style] : 0
  return { games, shots, passes, shift }
}

export function validScouting(w: WorldState) {
  if (!w.office?.scouting) return false
  const report = w.lastMatch
  if (report?.status !== 'live') return true
  const id = report.homeId === w.clubId ? report.awayId : report.homeId
  const { shift } = scoutReport(w, w.clubs[id])
  return (report.keyMoments ?? []).every(m => m.scout === (shift && openPlay(m) ? shift : undefined))
}

export function openPlay(m: KeyMoment) {
  return m.kind !== 'penalty' && m.kind !== 'freeKick' && !m.id.includes(':line:')
}

function scoutAdjustment(o: KeyMomentOption, shift: number) {
  const key = o.id.split(':').at(-1)
  if (o.goalOnSuccess || key === 'dribble' || key === 'carry') return shift
  if (o.assistOnSuccess || key === 'combine') return -shift
  return 0
}

export function counterChoice(o: KeyMomentOption, shift?: number) {
  if (!shift) return
  const value = scoutAdjustment(o, shift)
  if (!value) return
  const bound = value > 0 ? Math.max(0.97, o.successChance) : Math.min(0.05, o.successChance)
  const next = value > 0 ? Math.min(bound, o.successChance + value / 100) : Math.max(bound, o.successChance + value / 100)
  const delta = Math.round((next - o.successChance) * 1000) / 10
  if (!delta) return
  const label = (delta > 0 ? '防线空当 +' : '针对防守 ') + delta + '%'
  o.successBasisZh = [o.successBasisZh, label].filter(Boolean).join('、')
  o.successChance = Math.round(next * 1000) / 1000
}
