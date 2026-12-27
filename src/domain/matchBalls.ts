import { z } from 'zod'
import { celebrationGuide } from './celebration'
import { matchSides, snapshot } from './souvenirs'
import type { MatchGoal, MatchReport, WorldState } from './types'

const count = z.number().int().min(0).max(120)
const label = z.string().min(1).max(180)
const point = z.object({
  minute: count.min(1).max(90), scored: count.min(1), conceded: count, play: label,
  assist: label.optional(), assistId: label.optional(),
}).strict()
const ball = z.object({ game: snapshot, goals: z.array(point).min(3).max(120) }).strict()
export type MatchBall = z.infer<typeof ball>
export const matchBallsSchema = z.array(ball).max(4096)

function shot(m: MatchReport, g: MatchGoal) {
  if (g.fromKeyMoment) return '关键回合进球'
  const shots = m.events.filter(e => e.type === 'shot' && e.minute === g.minute && e.side === g.side && e.isUser)
  return shots.length === 1 ? shots[0].text : '射门得分'
}

function description(m: MatchReport, goal: MatchGoal) {
  const moment = goal.fromKeyMoment && m.keyMoments?.find(k => k.minute === goal.minute && k.outcome?.goal)
  const option = moment && moment.options.find(o => o.id === moment.outcome?.optionId)
  const play = moment && option ? moment.titleZh + ' · ' + option.labelZh : shot(m, goal)
  return goal.celebration ? play + ' · ' + celebrationGuide[goal.celebration.style][0] : play
}

export function ballGoals(m: MatchReport, playerId: string, ownId: string) {
  const side = m.homeId === ownId ? 'home' : 'away'
  let scored = 0
  let conceded = 0
  const result: MatchBall['goals'] = []
  for (const g of [...m.goals].sort((a, b) => a.minute - b.minute)) {
    if (g.side !== side) {
      conceded++
      continue
    }
    scored++
    if (g.scorerId !== playerId || !g.isUser) continue
    result.push({
      minute: g.minute, scored, conceded, play: description(m, g),
      ...(g.assistName && g.assistId ? { assist: g.assistName, assistId: g.assistId } : {}),
    })
  }
  return result
}

function validTimeline({ game, goals }: MatchBall, id: string) {
  let previous = { minute: 0, scored: 0, conceded: 0 }
  for (const g of goals) {
    if (g.minute < previous.minute || g.scored <= previous.scored || g.conceded < previous.conceded) return false
    if (g.assistId === id || Boolean(g.assistId) !== Boolean(g.assist)) return false
    previous = g
  }
  return previous.scored <= game.scored && previous.conceded <= game.conceded
}

function matchesLast(w: WorldState, { game, goals }: MatchBall) {
  const m = w.lastMatch
  if (!m || m.fixtureId !== game.fixture || m.season !== game.season) return true
  if (!Array.isArray(m.events)) return false
  if (m.status !== 'final' || goals.length !== m.userGoals || !Array.isArray(m.goals)) return false
  const sides = matchSides(m, game.ownId)
  for (const key of Object.keys(sides) as (keyof typeof sides)[]) if (sides[key] !== game[key]) return false
  const expected = ballGoals(m, w.playerId, game.ownId)
  return JSON.stringify(goals) === JSON.stringify(expected)
}

export function validMatchBalls(w: WorldState) {
  const balls = w.office?.matchBalls
  if (!balls) return false
  const ids = new Set<string>()
  for (const b of balls) {
    if (b.game.season > w.season || (b.game.season === w.season && b.game.week > w.week)) return false
    if (ids.has(b.game.id) || !validTimeline(b, w.playerId) || !matchesLast(w, b)) return false
    ids.add(b.game.id)
  }
  return true
}
