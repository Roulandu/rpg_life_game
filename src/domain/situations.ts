import type { KeyMoment, KeyMomentOption } from './matchTypes'

export function aerialEnd(m: KeyMoment) {
  if (m.kind !== 'headerDuel') return
  if (m.id.startsWith('km:air:attack:')) return 'attack'
  if (m.id.startsWith('km:air:defend:')) return 'defend'
}

export function protectsGoal(m: KeyMoment) {
  if (aerialEnd(m) === 'attack') return false
  return ['save','duel','clearance','headerDuel'].includes(m.kind)
}

export function optionsInPlay(m: KeyMoment) {
  const end = aerialEnd(m)
  if (!end) return m.options
  return m.options.filter(o => o.id === 'holdUp' || attacking(o) === (end === 'attack'))
}

function attacking(o: KeyMomentOption) {
  return !!(o.goalOnSuccess || o.assistOnSuccess)
}

export function supportArrives(m: KeyMoment, id: string) {
  return m.kind === 'oneOnOne' && /:(square|link|combine|split|layoff|master|safe)(@|$)/.test(id)
}
