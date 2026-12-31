import { z } from 'zod'
import { trackedPlayer } from './rival'
import type { MatchReport } from './matchTypes'
import type { WorldState } from './types'

const id = z.string().min(1).max(150)
const count = z.number().int().min(0).max(100000)
const pairSchema = z.object({
  id, name: id, games: count, training: count, links: count, reunions: count, apart: z.boolean(),
}).strict()
export type Partnership = z.infer<typeof pairSchema>
export const duoSchema = z.object({
  active: id.optional(), pairs: z.array(pairSchema),
  lastTraining: id.optional(), lastMatch: id.optional(),
}).strict().refine(d => {
  const ids = new Set(d.pairs.map(p => p.id))
  return ids.size === d.pairs.length && (!d.active || ids.has(d.active))
})

export function chemistry(p: Partnership) {
  return Math.min(100, p.training * 4 + p.games * 6 + p.links * 4)
}

export function activePartner(w: WorldState) {
  const duo = w.office?.duo
  return duo?.pairs.find(p => p.id === duo.active)
}

export function partnerOnPitch(w: WorldState, report: MatchReport) {
  const p = activePartner(w)
  if (!p || p.apart || !report.userPlayed || w.international?.live?.tier) return
  const side = report.homeId === w.clubId ? 'home' : 'away'
  if (report.lineups?.[side].some(slot => slot.id === p.id)) return p
}

function validPair(w: WorldState, pair: Partnership) {
  if (pair.id === w.playerId) return false
  const retired = w.retiredPlayers?.[pair.id]
  if (retired) return retired.name === pair.name
  const player = trackedPlayer(w, pair.id)
  return player?.id === pair.id && !player.isUser && player.position !== 'GK' && player.nameZh === pair.name &&
    pair.apart === (player.clubId !== w.clubId)
}

export function validPartners(w: WorldState) {
  const d = w.office?.duo
  if (!d || !d.pairs.every(p => validPair(w, p))) return false
  const report = w.lastMatch
  if (report?.status !== 'live') return true
  const p = partnerOnPitch(w, report)
  return validOptions(report, p, w.players[w.playerId].position === 'GK')
}

function validOptions(report: MatchReport, p: Partnership | undefined, keeper: boolean) {
  const allowed = p && chemistry(p) >= 30 ? 'duo:' + p.id : null
  const all = report.keyMoments?.flatMap(m => m.options) ?? []
  const relay = all.filter(o => o?.id?.startsWith('relay:'))
  if (relay.length && (keeper || !validRelay(p, relay))) return false
  const choices = all.filter(o => o?.id?.startsWith('duo:'))
  return choices.length <= 1 && choices.every(o => o.id === allowed && o.assistOnSuccess && !o.goalOnSuccess)
}

function validRelay(p: Partnership | undefined, choices: import('./matchTypes').KeyMomentOption[]) {
  const [o] = choices
  return choices.length === 1 && p && chemistry(p) >= 60 && o.id === 'relay:' + p.id && o.goalOnSuccess && !o.assistOnSuccess
}
