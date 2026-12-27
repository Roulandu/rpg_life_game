import { z } from 'zod'
import type { WorldState } from './types'
import type { MatchReport } from './matchTypes'
import { displayName } from './names'

const label = z.string().min(1).max(160)
const positive = z.number().int().positive()
const score = z.number().int().min(0).max(120)
const number = positive.max(99)
const opponent = z.object({ id: label, name: label, number, goals: score }).strict()
export const snapshot = z.object({
  id: label, fixture: label, season: positive, week: positive.max(52), day: positive.max(7),
  ownId: label, opponentId: label, own: label, opponent: label, stage: label,
  ownNumber: number, scored: score, conceded: score,
}).strict().refine(g => g.id === g.season + ':' + g.fixture && g.ownId !== g.opponentId)
export type GameSnapshot = z.infer<typeof snapshot>
type Candidate = z.infer<typeof opponent>
const offer = z.object({ game: snapshot, options: z.array(opponent).min(1).max(11) }).strict()
const shirt = z.object({ game: snapshot, player: opponent }).strict()
export const souvenirsSchema = z.object({ offer: offer.optional(), shirts: z.array(shirt).max(4096) }).strict()

export function gameCaption(g: GameSnapshot) {
  return '第 ' + g.week + ' 周第 ' + g.day + ' 天 · ' + g.stage + ' · ' + g.own + ' ' +
    g.scored + '–' + g.conceded + ' ' + g.opponent + '（90 分钟）'
}

export function matchSides(m: MatchReport, ownId: string) {
  const home = m.homeId === ownId
  return {
    ownId: home ? m.homeId : m.awayId, opponentId: home ? m.awayId : m.homeId,
    own: home ? m.homeName : m.awayName, opponent: home ? m.awayName : m.homeName,
    scored: home ? m.homeGoals : m.awayGoals, conceded: home ? m.awayGoals : m.homeGoals,
  }
}

function eligible(m: MatchReport, number: number, self?: { number: number }) {
  return m.userPlayed && m.userMinutes > 0 && self?.number === number && Array.isArray(m.goals)
}

function matchesReport(g: GameSnapshot, players: Candidate[], m: MatchReport) {
  const home = m.homeId === g.ownId
  const rivals = m.lineups?.[home ? 'away' : 'home']
  const self = m.lineups?.[home ? 'home' : 'away']?.find(p => p.isUser)
  if (!eligible(m, g.ownNumber, self) || !Array.isArray(rivals)) return false
  const sides = matchSides(m, g.ownId)
  for (const key of Object.keys(sides) as (keyof typeof sides)[]) if (sides[key] !== g[key]) return false
  return players.every(p => rivals.some(r => r.id === p.id && r.number === p.number && displayName(r) === p.name)
    && p.goals === m.goals.filter(goal => goal.scorerId === p.id).length)
}

function validEntry(w: WorldState, g: GameSnapshot, players: Candidate[]) {
  if (g.season > w.season || (g.season === w.season && g.week > w.week)) return false
  if (players.some(p => p.id === w.playerId || p.goals > g.conceded)) return false
  if (new Set(players.map(p => p.id)).size !== players.length) return false
  if (new Set(players.map(p => p.number)).size !== players.length) return false
  const m = w.lastMatch
  return !m || m.season !== g.season || m.fixtureId !== g.fixture || matchesReport(g, players, m)
}

export function validSouvenirs(w: WorldState) {
  const s = w.office?.souvenirs
  if (!s) return false
  const seen = new Set<string>()
  for (const { game, player } of s.shirts) {
    if (seen.has(game.id) || !validEntry(w, game, [player])) return false
    seen.add(game.id)
  }
  if (!s.offer) return true
  const { game, options } = s.offer
  const m = w.lastMatch
  if (m?.status === 'final' && (m.fixtureId !== game.fixture || m.season !== game.season)) return false
  return !seen.has(game.id) && validEntry(w, game, options)
}
