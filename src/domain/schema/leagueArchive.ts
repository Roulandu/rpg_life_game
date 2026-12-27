import { z } from 'zod'
import { managerId } from '../coaching'
import { foreignDivision, nations } from '../international'
import type { WorldState } from '../types'

const count = z.number().int().nonnegative()
const text = z.string().min(1)
const coach = z.object({ id: text, name: text, nameZh: text, age: count, style: text, quality: count })
const team = z.object({ budget: count, wageBudget: count, coach, squadIds: z.array(text).length(23) })
const stats = z.object({
  clubId: text, season: count, appearances: count, starts: count, minutes: count, goals: count,
  assists: count, ratingSum: z.number().nonnegative(), ratingCount: count, yellowCards: count, redCards: count,
})
const contract = z.tuple([count, count, count, count.positive()]).refine(([, start, end]) => end >= start)

export function archiveSchema(player: z.ZodType) {
  return z.record(text, z.object({
    season: count, clubs: z.record(text, team), players: z.record(text, player),
    contracts: z.record(text, contract), stats: z.record(text, stats),
  }))
}

type Archive = NonNullable<WorldState['departed']>[string]

function validIdentity(a: Archive, code: string, id: string) {
  if (id.startsWith('academy:')) return !!a.players[id] && id.includes(':club:' + code + ':')
  const key = id.slice(7, -3)
  return id.startsWith('player:') && Object.hasOwn(a.clubs, key) && /:(0[1-9]|1[0-9]|2[0-3])$/.test(id)
}

function validSlot(a: Archive, code: string, club: string, id: string) {
  const p = a.players[id]
  const row = a.contracts[id]
  if (!row || row[0] > a.season - 14 || row[0] < a.season - 60) return false
  if (p && (p.id !== id || p.isUser || p.clubId !== club || p.contract.clubId !== club)) return false
  const line = a.stats[id]
  if (line && (line.clubId !== club || line.season !== a.season)) return false
  return validIdentity(a, code, id)
}

function registered(a: Archive, code: string) {
  const ids = new Set<string>()
  const clubs = [...foreignDivision(code), ...foreignDivision(code, 2)]
  if (Object.keys(a.clubs).length !== clubs.length) return false
  for (const { id } of clubs) {
    const team = a.clubs[id]
    if (!team || !managerId(id, team.coach.id)) return false
    for (const key of team.squadIds) {
      if (ids.has(key) || !validSlot(a, code, id, key)) return false
      ids.add(key)
    }
  }
  return [a.contracts, a.players, a.stats].every(group => Object.keys(group).every(key => ids.has(key)))
}

export function validArchives(w: WorldState) {
  return Object.entries(w.departed ?? {}).every(([code, a]) =>
    nations.some(n => n.code === code) && a.season <= w.season &&
    w.clubs[w.clubId]?.countryCode !== code && !Object.keys(w.loanHome?.clubs ?? {}).some(id => a.clubs[id]) &&
    registered(a, code))
}