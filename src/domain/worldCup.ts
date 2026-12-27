import { z } from 'zod'
import { createRng } from '../lib'
import { nations } from './international'

export const cupWeeks = [5, 10, 15, 20, 25, 28, 31, 35]
const code = z.string().length(3)
const n = z.number().int().min(0).max(120)
const pair = z.tuple([n, n])
const gameSchema = z.object({
  id: z.string().min(1).max(80), week: n, home: code, away: code, score: pair.optional(),
  winner: code.optional(), extra: pair.optional(), penalties: pair.optional(), played: z.boolean().optional(),
}).strict()
const edition = z.object({
  season: z.number().int().positive(), groups: z.array(z.array(code).length(5)).length(3),
  games: z.array(gameSchema).min(30).max(37),
}).strict()
export const cupsSchema = z.array(edition).max(100)
export type WorldCup = z.infer<typeof edition>
export type WorldGame = z.infer<typeof gameSchema>

export function nextWorldCup(season: number) {
  return season + ((2029 - season) % 4 + 4) % 4
}

export function worldStage(week: number) {
  const index = cupWeeks.indexOf(week)
  return index < 5 ? '资格赛第 ' + (index + 1) + ' 轮' : ['八强', '半决赛', '决赛'][index - 5]
}

function addGame(cup: WorldCup, week: number, home: string, away: string) {
  const id = ['national', 'world', cup.season, cup.games.length].join(':')
  cup.games.push({ id, week, home, away })
}

export function cupDraw(seed: number, season: number): WorldCup {
  const teams = createRng(seed, 'world-draw', season).shuffle(nations.map(n => n.code))
  const groups = [0, 5, 10].map(i => teams.slice(i, i + 5))
  const cup: WorldCup = { season, groups, games: [] }
  for (let r = 0; r < 5; r++) {
    for (const group of groups) {
      for (const k of [1, 2]) addGame(cup, cupWeeks[r], group[(r + k) % 5], group[(r + 5 - k) % 5])
    }
  }
  return cup
}

function groupRow(cup: WorldCup, code: string) {
  let points = 0
  let played = 0
  let goals = 0
  let diff = 0
  for (const g of cup.games.slice(0, 30)) {
    if (!g.score || (g.home !== code && g.away !== code)) continue
    const a = g.score[g.home === code ? 0 : 1]
    const b = g.score[g.home === code ? 1 : 0]
    played++
    goals += a
    diff += a - b
    points += a === b ? 1 : a > b ? 3 : 0
  }
  return { code, played, goals, diff, points }
}

type Row = ReturnType<typeof groupRow>
function compare(a: Row, b: Row) {
  return b.points - a.points || b.diff - a.diff || b.goals - a.goals || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0)
}

export function cupGroups(cup: WorldCup) {
  return cup.groups.map(group => group.map(code => groupRow(cup, code)).sort(compare))
}

export function cupQualified(cup: WorldCup) {
  if (cup.games.slice(0, 30).some(g => !g.score)) return []
  const groups = cupGroups(cup)
  return [0, 1, 2].flatMap(i => groups.map(g => g[i]).sort(compare)).slice(0, 8).map(r => r.code)
}

export function advanceBracket(cup: WorldCup) {
  const count = cup.games.length
  if (![30, 34, 36].includes(count) || cup.games.some(g => !g.score)) return
  const size = count === 30 ? 8 : count === 34 ? 4 : 2
  const teams = count === 30 ? cupQualified(cup) : cup.games.slice(-size).map(g => g.winner!)
  const week = size === 8 ? 28 : size === 4 ? 31 : 35
  for (let i = 0; i < size / 2; i++) addGame(cup, week, teams[i], teams[size - 1 - i])
}
