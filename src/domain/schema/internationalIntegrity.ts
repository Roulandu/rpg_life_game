import { foreignDivision, nations } from '../international'
import type { WorldState } from '../types'

function validCallUp(w: WorldState, squad: string[] = []) {
  if (!squad.includes(w.playerId) || squad.length < 11 || new Set(squad).size !== squad.length) return false
  const pool = w.international?.pool
  if (!pool) return squad.every(id => id === w.playerId || (id.startsWith('guest:' + w.clubId + ':') &&
    w.players[id]?.clubId === w.clubId))
  if (pool.season !== w.season || pool.tier !== w.international?.live?.tier) return false
  return squad.every(id => id === w.playerId || pool.players.some(p =>
    p.id === id && p.name === w.players[id]?.name && w.players[id].clubId === w.clubId))
}

function validTeam(w: WorldState, opponent: string) {
  const team = w.clubs[opponent]
  if (!team || team.id !== opponent || opponent === w.clubId) return false
  if (team.squadIds.length < 11 || !team.squadIds.every(id => Object.hasOwn(w.players, id))) return false
  const live = w.international!.live!
  if (!live.tier) return w.international?.cup?.teams.some(t => t.id === opponent) === true
  return validCallUp(w, live.squad) && !!live.minutes
}

function inProgress(w: WorldState, id: string) {
  const f = w.fixtures[id]
  return f && f.id === w.lastMatch?.fixtureId && f.week === w.week && f.day === w.day && f.season === w.season
}

function validPool(w: WorldState) {
  const pool = w.international?.pool
  return !pool || (pool.season <= w.season && pool.country === w.players[w.playerId]?.nationality)
}

export function validInternational(w: WorldState) {
  if (!validPool(w)) return false
  const live = w.international?.live
  if (!live) return true
  const f = w.fixtures[live.fixtureId]
  if (!inProgress(w, live.fixtureId) || ![f.homeId, f.awayId].includes(w.clubId)) return false
  if (f.competitionId !== (live.tier ? 'national' : 'continental')) return false
  const opponent = f.homeId === w.clubId ? f.awayId : f.homeId
  return opponent === live.opponent.id && validTeam(w, opponent)
}

export function validPyramid(w: WorldState) {
  const countries = w.international?.pyramid ?? {}
  for (const [code, entry] of Object.entries(countries)) {
    if (!nations.some(n => n.code === code)) return false
    const ids = new Set([...foreignDivision(code), ...foreignDivision(code, 2)].map(t => t.id))
    if (entry.champion && !ids.has(entry.champion)) return false
    if (![...entry.top, ...entry.lower].every(id => ids.has(id))) return false
  }
  return true
}
