import { overall } from '../domain'
import type { Player, WorldState } from '../domain'
import { previewRoster } from '../engine'
import { createClub, getCountryPack } from '../world'

function currentSquad(w: WorldState, id: string) {
  if (w.clubs[id] && w.clubs[id].leagueId !== 'guest') return w
  return w.loanHome?.clubs[id] ? w.loanHome : null
}

function seedTeam(id: string) {
  return getCountryPack(id.split(':')[1])?.clubs.find(c => c.id === id)
}

export function clubSummary(w: WorldState, id: string) {
  const seed = seedTeam(id)
  if (!seed) return null
  const loaded = currentSquad(w, id)
  const squadStatus = loaded ? 'materialized' as const : 'metadata' as const
  const table = w.international?.pyramid?.[id.split(':')[1]]
  const tier = loaded?.clubs[id].tier ?? (table ? (table.top.includes(id) ? 1 : 2) : seed.tier)
  return { id, name: loaded?.clubs[id].nameZh ?? seed.nameZh, squadStatus, tier }
}

function profile(p: Player) {
  return { id: p.id, name: p.nameZh, position: p.position, age: p.age, ability: overall(p) }
}

export function scoutClub(w: WorldState, id: string) {
  const summary = clubSummary(w, id)
  if (!summary) return null
  const active = currentSquad(w, id)
  const squad = active
    ? active.clubs[id].squadIds.map(key => active.players[key])
    : loadSquad(w, id)
  return { ...summary, squadStatus: 'materialized' as const, squad: squad.map(profile) }
}

function loadSquad(w: WorldState, id: string) {
  const players: WorldState['players'] = {}
  const club = createClub(seedTeam(id)!, w.seed, players)
  return previewRoster(w, club, players)
}