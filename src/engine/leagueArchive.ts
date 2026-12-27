import type { Player, WorldState } from '../domain'
import { replenishSquads } from './academy'

type Archive = NonNullable<WorldState['departed']>[string]
type Destination = NonNullable<WorldState['loanHome']>

function track(a: Archive, p: Player, contacts: Set<string>, ending: boolean) {
  const c = p.contract
  a.contracts[p.id] = [p.birthYear, c.startSeason, c.endSeason, c.wageWeekly]
  if (contacts.has('rel:teammate:' + p.id) || p.history.length || p.id.startsWith('academy:')) {
    a.players[p.id] = p
  }
  if (!ending && p.seasonStats.appearances) a.stats[p.id] = p.seasonStats
}

function trackedContacts(w: WorldState) {
  const former = Object.values(w.international?.former ?? {}).flat()
  const contacts = new Set([...Object.keys(w.relationships), ...former.map(r => r.id)])
  if (w.office?.rival) contacts.add('rel:teammate:' + w.office.rival.id)
  for (const pair of w.office?.duo?.pairs ?? []) contacts.add('rel:teammate:' + pair.id)
  return contacts
}

/** 普通球员由恒定种子恢复，人员流动、重要人物和新秀不能靠初始名单推断。 */
export function rememberLeague(w: WorldState, fee: number, ending = false) {
  const all = w.departed ??= {}
  const contacts = trackedContacts(w)
  const a: Archive = { season: w.season, clubs: {}, players: {}, contracts: {}, stats: {} }
  const code = w.clubs[w.clubId].countryCode
  for (const club of Object.values(w.clubs)) {
    if (club.countryCode !== code) continue
    const { coach, wageBudget, id } = club
    const squadIds = club.squadIds.filter(key => key !== w.playerId)
    const budget = club.budget + (id === w.clubId ? fee : 0)
    a.clubs[id] = { budget, wageBudget, coach, squadIds }
    for (const key of squadIds) track(a, w.players[key], contacts, ending)
  }
  all[code] = a
}

function register(a: Archive, p: Player, clubId: string, season: number) {
  const [birth, start, end, wageWeekly] = a.contracts[p.id]
  p.birthYear = birth
  p.age = season - birth
  p.clubId = clubId
  p.contract = { clubId, wageWeekly, startSeason: end < season ? season : start, endSeason: Math.max(end, season) }
  p.seasonStats = a.stats[p.id] ?? {
    clubId, season, appearances: 0, starts: 0, minutes: 0, goals: 0, assists: 0,
    ratingSum: 0, ratingCount: 0, yellowCards: 0, redCards: 0,
  }
  return p
}

export function restoreLeague(w: WorldState, dest: Destination, code: string) {
  const a = w.departed?.[code]
  if (!a) return false
  const players: WorldState['players'] = {}
  for (const [id, saved] of Object.entries(a.clubs)) {
    Object.assign(dest.clubs[id], saved)
    for (const key of saved.squadIds) {
      players[key] = register(a, a.players[key] ?? dest.players[key], id, w.season)
    }
  }
  dest.players = players
  if (a.season < w.season) replenishSquads({ ...w, ...dest, season: w.season - 1 })
  delete w.departed![code]
  return a.season === w.season
}
/** 只在临时球队中应用离境名单。复用正式回归的退役补位，隔离所有可写引用。 */
export function previewRoster(w: WorldState, club: WorldState['clubs'][string], players: WorldState['players']) {
  const code = club.countryCode
  const a = w.departed?.[code]
  const snapshot = a?.clubs[club.id]
  if (!snapshot || !a) return club.squadIds.map(id => players[id])
  const saved = structuredClone(snapshot)
  const retained: WorldState['players'] = {}
  for (const id of saved.squadIds) {
    if (a.players[id]) retained[id] = structuredClone(a.players[id])
  }
  const archive = { ...a, clubs: { [club.id]: saved }, players: retained }
  const view = { ...w, departed: { [code]: archive }, relationships: {}, retiredPlayers: {} }
  const dest = { clubs: { [club.id]: club }, leagues: {}, players }
  restoreLeague(view, dest, code)
  return club.squadIds.map(id => dest.players[id])
}
