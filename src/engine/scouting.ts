import { counterChoice, openPlay, scoutReport } from '../domain'
import type { KeyMoment, MatchReport, WorldState } from '../domain'

export function actions(m: KeyMoment) {
  const id = m.outcome?.optionId.split('@')[0]
  const choice = m.options.find(o => o.id === id)
  const sequence = m.sequence?.map(s => s.split('@')[0].split(':')[2]) ?? []
  const shot = choice?.goalOnSuccess || id === 'carry' || sequence.some(s => ['dribble', 'shoot', 'solo', 'masterShot', 'long'].includes(s))
  const pass = choice?.assistOnSuccess || ['simple', 'backPass', 'safeCross'].includes(id ?? '') ||
    sequence.some(s => ['combine', 'launch', 'square', 'layoff', 'link', 'split'].includes(s))
  return { shot: Number(!!shot && m.kind !== 'penalty'), pass: Number(!!pass) }
}

export function observe(w: WorldState, report: MatchReport) {
  const list = w.office?.scouting
  const match = report.season + ':' + report.fixtureId
  if (!list || !report.userPlayed || report.status !== 'final' || list.some(row => row.match === match)) return
  const plays = (report.keyMoments ?? []).filter(openPlay).filter(m => m.outcome).map(actions)
  const shots = plays.reduce((n, p) => n + p.shot, 0)
  const passes = plays.reduce((n, p) => n + p.pass, 0)
  list.unshift({ match, shots, passes })
  list.splice(5)
}

export function prepareDefense(w: WorldState, report: MatchReport) {
  const id = report.homeId === w.clubId ? report.awayId : report.homeId
  const { shift } = scoutReport(w, w.clubs[id])
  if (!shift) return
  for (const m of (report.keyMoments ?? []).filter(openPlay)) {
    if (m.scout !== undefined) continue
    m.scout = shift
    for (const choice of m.options) counterChoice(choice, shift)
    m.defaultOptionId = [...m.options].sort((a, b) => b.successChance - a.successChance)[0].id
  }
}
