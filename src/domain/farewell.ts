import { z } from 'zod'
import { createRng } from '../lib'
import { displayName } from './names'
import { seasons } from './museum'
import { trackedPlayer } from './rival'
import type { WorldState } from './types'

const text = z.string().min(1).max(180)
const person = z.object({ id: text, name: text, role: z.enum(['本人', '宿敌', '搭档', '队友']) }).strict()
const choice = z.enum(['shoot', 'pass', 'duel'])
const game = z.object({
  host: person, season: z.number().int().positive(), week: z.number().int().min(1).max(38),
  guests: z.array(person).max(4), choices: z.array(choice).max(3),
}).strict()
export const farewellSchema = z.array(game)
export type FarewellGame = z.infer<typeof game>
export type FarewellChoice = z.infer<typeof choice>
type Person = z.infer<typeof person>
const minutes = [12, 55, 89]

function contacts(w: WorldState) {
  const former = Object.values(w.international?.former ?? {}).flat()
  const rows = [...Object.values(w.relationships), ...former]
  const ids = rows.filter(r => r.role === 'teammate').map(r => r.id.slice('rel:teammate:'.length))
  return new Set([...ids, ...(w.office?.duo?.pairs ?? []).map(p => p.id)])
}

export function farewellHosts(w: WorldState): Person[] {
  const games = w.office?.farewells
  if (!games || games[0]?.choices.length < 3) return []
  const played = new Set(games.map(g => g.host.id))
  const hosts: Person[] = []
  if (w.retired && !played.has(w.playerId)) hosts.push({ role: '本人', id: w.playerId, name: displayName(w.players[w.playerId]) })
  return [...hosts, ...teammateHosts(w, played)]
}

function teammateHosts(w: WorldState, played: Set<string>) {
  const hosts: Person[] = []
  const known = contacts(w)
  const shared = new Set(seasons(w).map(s => s.season + ':' + s.clubId))
  for (const [id, p] of Object.entries(w.retiredPlayers ?? {})) {
    if (played.has(id) || id === w.playerId || p.season > w.season || p.season < w.season - 2) continue
    if (known.has(id) || shared.has(p.season + ':' + p.clubId)) hosts.push({ role: '队友', id, name: p.name })
  }
  return hosts
}

export function farewellGuests(w: WorldState, host: string) {
  const guests = new Map<string, Person>()
  const rival = w.office?.rival
  if (rival) guests.set(rival.id, { role: '宿敌', id: rival.id, name: rival.name })
  for (const p of w.office?.duo?.pairs ?? []) {
    if (!guests.has(p.id)) guests.set(p.id, { role: '搭档', id: p.id, name: p.name })
  }
  addContacts(w, guests)
  guests.delete(w.playerId)
  guests.delete(host)
  return [...guests.values()]
}

function knownName(w: WorldState, id: string) {
  return w.retiredPlayers?.[id]?.name ?? trackedPlayer(w, id)?.nameZh
}

function addContacts(w: WorldState, guests: Map<string, Person>) {
  for (const id of contacts(w)) {
    const name = knownName(w, id)
    if (name && !guests.has(id)) guests.set(id, { role: '队友', id, name })
  }
}

function chances(g: FarewellGame, step: number) {
  const pair = g.guests.find(p => p.role === '搭档')
  const rival = g.guests.find(p => p.role === '宿敌')
  const friend = pair ?? g.guests.find(p => p.role === '队友')
  const partner = g.host.role === '本人' ? friend?.name ?? '老友' : g.host.name
  const options: { id: FarewellChoice; label: string; chance: number; play: string }[] = [
    { id: 'shoot', label: '自己射门', chance: [47, 36, 64][step], play: '你迎球抽射' },
    { id: 'pass', label: '传切配合', chance: [52, 61, 43][step] + (pair ? 14 : 0), play: '你和' + partner + '撞墙配合' },
  ]
  if (rival) options.push({ id: 'duel', label: '单挑宿敌', chance: [56, 46, 67][step], play: '你与' + rival.name + '展开一对一较量' })
  return options
}

export function farewellView(w: WorldState, g: FarewellGame) {
  let home = 0
  let away = 0
  const timeline = g.choices.map((id, i) => {
    const rng = createRng(w.seed, 'farewell', w.playerId, g.host.id, i)
    const action = chances(g, i).find(o => o.id === id)!
    const goal = rng.int(1, 100) <= action.chance
    const reply = rng.int(1, 100) <= (id === 'duel' ? 58 : 38)
    if (goal) home++
    if (reply) away++
    return minutes[i] + '′ · ' + action.play + (goal ? '，球进了！' : '，被挡出。') + (reply ? '对方反击破门。' : '')
  })
  const step = g.choices.length
  return { timeline, home, away, minute: minutes[step], options: step === 3 ? [] : chances(g, step) }
}

function validGuest(w: WorldState, guest: Person) {
  if (guest.role === '宿敌' && w.office?.rival?.id !== guest.id) return false
  if (guest.role === '搭档' && !w.office?.duo?.pairs.some(p => p.id === guest.id)) return false
  return knownName(w, guest.id) === guest.name
}

function validGuests(w: WorldState, g: FarewellGame) {
  const ids = new Set([w.playerId, g.host.id])
  for (const guest of g.guests) {
    if (guest.role === '本人' || ids.has(guest.id)) return false
    ids.add(guest.id)
    if (!validGuest(w, guest)) return false
  }
  return !g.choices.includes('duel') || g.guests.some(p => p.role === '宿敌')
}

function validHost(w: WorldState, g: FarewellGame) {
  if (g.season > w.season || (g.season === w.season && g.week > w.week)) return false
  if (g.host.role === '本人') return !!w.retired && g.host.id === w.playerId && g.host.name === displayName(w.players[w.playerId])
  const p = w.retiredPlayers?.[g.host.id]
  return g.host.role === '队友' && p?.name === g.host.name && p.season <= g.season && g.season <= p.season + 2
}

export function validFarewells(w: WorldState) {
  const games = w.office?.farewells
  return !!games && new Set(games.map(g => g.host.id)).size === games.length &&
    games.every((g, i) => (!i || g.choices.length === 3) && validHost(w, g) && validGuests(w, g))
}
