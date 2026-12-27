import { z } from 'zod'
import { userEntryMinuteOf } from './matchMinutes'
import { chemistry, partnerOnPitch } from './partnership'
import type { MatchGoal, MatchReport, WorldState } from './types'

export const celebrationGuide = {
  passion: ['激情庆祝', '球迷基础 +2'],
  quiet: ['拒绝庆祝', '教练信任 +1'],
  partner: ['搭档庆祝', '搭档士气 +3，已有关系信任 +2'],
  respect: ['致敬老东家', '媒体声望 +2'],
} as const
export type CelebrationStyle = keyof typeof celebrationGuide

const count = z.number().int().min(0).max(100000)
export const celebrationSchema = z.object({ passion: count, quiet: count, partner: count, respect: count }).strict()
const choice = z.object({
  style: z.enum(['passion', 'quiet', 'partner', 'respect']),
  partner: z.string().min(1).max(150).optional(),
}).strict().refine(c => (c.style === 'partner') === !!c.partner)
export type Celebration = z.infer<typeof choice>

function former(w: WorldState, opponent: string) {
  const deals = w.office?.transfers ?? []
  return deals.some(d => d.fromId === opponent && ['签约', '免签报到', '租借', '归队'].includes(d.kind)) ||
    w.players[w.playerId].history.some(h => h.clubId === opponent && h.appearances > 0)
}

export function celebrationOptions(w: WorldState, m: MatchReport) {
  const options: CelebrationStyle[] = ['passion', 'quiet']
  if (w.international?.live?.tier) return options
  const partner = partnerOnPitch(w, m)
  if (partner && chemistry(partner) >= 30) options.push('partner')
  if (former(w, m.homeId === w.clubId ? m.awayId : m.homeId)) options.push('respect')
  return options
}

export function ownGoalToCelebrate(w: WorldState, m: MatchReport, g: MatchGoal) {
  const side = m.homeId === w.clubId ? 'home' : 'away'
  return m.userPlayed && g.scorerId === w.playerId && g.isUser && g.side === side &&
    g.minute >= userEntryMinuteOf(m) && g.minute <= m.currentMinute
}

function validChoice(w: WorldState, m: MatchReport, g: MatchGoal) {
  if (g.celebration === undefined) return true
  const c = choice.safeParse(g.celebration)
  if (!c.success || !g.isUser || g.scorerId !== w.playerId) return false
  if (m.status === 'final') return true
  if (!ownGoalToCelebrate(w, m, g) || !celebrationOptions(w, m).includes(c.data.style)) return false
  return !c.data.partner || c.data.partner === partnerOnPitch(w, m)?.id
}

export function validCelebrations(w: WorldState) {
  if (!w.office?.celebrations) return false
  const m = w.lastMatch
  return !m?.goals || (Array.isArray(m.goals) && m.goals.every(g => !!g && validChoice(w, m, g)))
}
