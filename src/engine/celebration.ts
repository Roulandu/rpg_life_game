import { celebrationGuide, celebrationOptions, clamp, ownGoalToCelebrate, partnerOnPitch } from '../domain'
import type { CareerAction, MatchGoal, MatchReport, WorldState } from '../domain'
import { appendEvent } from './matchReport'
import { adjustRelationship, adjustRoleTrust } from './relationships'

type Request = Extract<CareerAction, { type: 'celebrate' }>

function label(w: WorldState, m: MatchReport, style: Request['style']) {
  const title = celebrationGuide[style][0]
  if (style === 'partner') return title + ' · 你和' + partnerOnPitch(w, m)!.name + '在角旗区击掌。'
  if (style === 'respect') return title + ' · 你向' + (m.homeId === w.clubId ? m.awayName : m.homeName) + '的看台鞠躬。'
  return style === 'quiet' ? title + ' · 你示意队友回到中圈。' : title + ' · 你冲向看台，球迷齐声回应。'
}

export function celebrate(w: WorldState, action: Request) {
  const m = w.lastMatch
  if (!m || m.status !== 'live' || action.fixture !== m.fixtureId || !Number.isInteger(action.index)) return null
  const goal = m.goals[action.index]
  if (!goal || goal.celebration || !ownGoalToCelebrate(w, m, goal)) return null
  const style = action.style
  if (!celebrationOptions(w, m).includes(style)) return null
  goal.celebration = style === 'partner' ? { style, partner: partnerOnPitch(w, m)!.id } : { style }
  const text = label(w, m, style)
  appendEvent(m, { minute: goal.minute, type: 'info', side: goal.side, isUser: true, text })
  w.fixtures[m.fixtureId].report = m
  return text
}

function celebrateTogether(w: WorldState, id: string) {
  const partner = w.players[id]
  partner.morale = clamp(partner.morale + 3, 0, 100)
  adjustRelationship(w.relationships['rel:teammate:' + id], 2)
}

function feedback(w: WorldState, choice: NonNullable<MatchGoal['celebration']>) {
  const rep = w.players[w.playerId].reputation
  switch (choice.style) {
    case 'passion': rep.fanbase = clamp(rep.fanbase + 2, 0, 100); break
    case 'quiet': adjustRoleTrust(w, 'coach', 1); break
    case 'partner': celebrateTogether(w, choice.partner!); break
    case 'respect': rep.media = clamp(rep.media + 2, 0, 100); break
  }
}

export function settleCelebrations(w: WorldState, m: MatchReport) {
  const counts = w.office?.celebrations
  if (!counts) return
  for (const goal of m.goals) {
    if (!goal.celebration || !ownGoalToCelebrate(w, m, goal)) continue
    counts[goal.celebration.style]++
    feedback(w, goal.celebration)
  }
}
