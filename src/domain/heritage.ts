import { z } from 'zod'
import { nations } from './international'
import { seasons } from './museum'
import { displayName } from './names'
import type { CareerCreateOptions, WorldState } from './types'

const origin = z.enum(['school', 'trial'])
export type Successor = Pick<CareerCreateOptions, 'clubId' | 'name' | 'position' | 'archetype' | 'nationality'> &
  { origin: z.infer<typeof origin> }
const text = z.string().min(1).max(180)
const n = z.number().int().nonnegative()
const year = n.positive()
const ancestor = z.object({
  id: text, name: text, season: year, club: text, team: text, school: z.boolean(),
  apps: n, goals: n, assists: n, awards: n,
  golden: z.array(z.object({ season: year, id: text, name: text, team: text }).strict()),
  champions: z.array(z.object({ season: year, country: z.string().length(3) }).strict()),
}).strict()
export const heritageSchema = z.object({ origin: origin.optional(), ancestors: z.array(ancestor) }).strict()

export function inheritHistory(w: WorldState, origin: Successor['origin']) {
  const rows = seasons(w)
  const golden = (w.office?.goldenBalls ?? []).map(({ season, ranking }) => {
    const { id, name, team } = ranking[0]
    return { season, id, name, team }
  })
  const champions = (w.office?.worldCups ?? []).flatMap(cup => {
    const country = cup.games[36]?.winner
    return country ? [{ season: cup.season, country }] : []
  })
  const last = {
    id: w.playerId, name: displayName(w.players[w.playerId]), season: w.season - 1,
    club: w.clubId, team: w.clubs[w.clubId].nameZh, school: w.office?.foundation?.founder === w.playerId,
    apps: rows.reduce((v, r) => v + r.appearances, 0), goals: rows.reduce((v, r) => v + r.goals, 0),
    assists: rows.reduce((v, r) => v + r.assists, 0), awards: rows.reduce((v, r) => v + r.awards.length, 0),
    golden, champions,
  }
  return { origin, ancestors: [...(w.office?.heritage?.ancestors ?? []), last] }
}

type RecordRow = z.infer<typeof ancestor>

function validYears(rows: { season: number }[], after: number, until: number) {
  return new Set(rows.map(r => r.season)).size === rows.length &&
    rows.every(r => r.season > after && r.season <= until)
}

function retired(w: WorldState, a: RecordRow) {
  const row = w.retiredPlayers?.[a.id]
  return row && !w.players[a.id] && row.name === a.name && row.clubId === a.club && row.season === a.season
}

function linked(w: WorldState, a: RecordRow, after: number) {
  if (!retired(w, a)) return false
  if (a.season <= after || a.season >= w.season) return false
  if (a.school !== (w.office?.foundation?.founder === a.id)) return false
  return validYears(a.golden, after, a.season) && validYears(a.champions, after, a.season) &&
    a.champions.every(c => nations.some(n => n.code === c.country) && (c.season - 2029) % 4 === 0)
}

export function validHeritage(w: WorldState) {
  const d = w.office?.heritage
  if (!d || !!d.origin !== !!d.ancestors.length) return false
  if (d.origin === 'school' && !d.ancestors.some(a => a.school)) return false
  return new Set(d.ancestors.map(a => a.id)).size === d.ancestors.length &&
    d.ancestors.every((a, i) => linked(w, a, d.ancestors[i - 1]?.season ?? 0))
}
