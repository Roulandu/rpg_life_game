import type { WorldState } from './types'
import { advanceBracket, cupDraw, nextWorldCup, type WorldCup, type WorldGame } from './worldCup'
import { nations } from './international'

function validDecision(g: WorldGame) {
  if (!g.score || g.week <= 25) return !g.winner && !g.extra && !g.penalties
  const tied = g.score[0] === g.score[1]
  if (tied !== !!g.extra) return false
  const [a, b] = g.extra ?? g.score
  if ((a === b) !== !!g.penalties) return false
  const [x, y] = g.penalties ?? [a, b]
  return x !== y && g.winner === (x > y ? g.home : g.away)
}

function consistent(w: WorldState, cup: WorldCup, g: WorldGame) {
  const active = w.international?.live?.fixtureId === g.id
  if (active) return !g.score && w.week === g.week && w.season === cup.season
  if (!g.score) return !g.played
  if (cup.season === w.season && g.week > w.week) return false
  if (!g.played) return true
  return validAppearance(w, cup, g)
}

function validAppearance(w: WorldState, cup: WorldCup, g: WorldGame) {
  const user = w.players[w.playerId]
  const code = nations.find(n => n.nameZh === user?.nationality)?.code
  const own = g.home === code ? 0 : 1
  if (g.home !== code && g.away !== code) return false
  return w.international?.matches.some(m => m.tier === '成年队' && m.season === cup.season && m.week === g.week
    && m.scored === g.score![own] && m.conceded === g.score![1 - own])
}

function validEdition(w: WorldState, cup: WorldCup) {
  const expected = cupDraw(w.seed, cup.season)
  if (JSON.stringify(expected.groups) !== JSON.stringify(cup.groups)) return false
  for (const [i, g] of cup.games.entries()) {
    const match = expected.games[i]
    if (!match || g.id !== match.id || match.week !== g.week || g.home !== match.home || g.away !== match.away) return false
    if (!validDecision(g) || !consistent(w, cup, g)) return false
    Object.assign(match, g)
    if (i + 1 === expected.games.length) advanceBracket(expected)
  }
  return cup.games.length === expected.games.length
}

export function validCups(w: WorldState) {
  const cups = w.office?.worldCups
  if (!cups) return false
  return cups.every((cup, i) => cup.season < (cups[i - 1]?.season ?? w.season + 1)
    && nextWorldCup(cup.season) === cup.season && validEdition(w, cup))
}
