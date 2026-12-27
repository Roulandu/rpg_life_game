import { advanceBracket, clamp, cupDraw, cupQualified, nations, nationOf, nextWorldCup, worldStage } from '../domain'
import type { MatchReport, WorldCup, WorldGame, WorldState } from '../domain'
import { createRng } from '../lib'
import { decide } from './domesticCup'
import { callForWorldCup } from './worldCupLive'

function background(w: WorldState, g: WorldGame): [number, number] {
  const rng = createRng(w.seed, 'world-game', g.id)
  const strength = (code: string) => nations.find(n => n.code === code)!.reputation
  const gap = (strength(g.home) - strength(g.away)) / 36
  return [rng.poisson(Math.max(0.2, 1.35 + gap)), rng.poisson(Math.max(0.2, 1.35 - gap))]
}

function announce(w: WorldState, cup: WorldCup, game: WorldGame) {
  const p = w.players[w.playerId]
  const winner = game.winner
  let body = ''
  if (game.week === 35 && winner) {
    body = nationOf(winner) + '赢得世界冠军。'
    if (nationOf(winner) === p.nationality && cup.games.some(g => g.played)) {
      p.reputation.world = clamp(p.reputation.world + 10, 0, 100)
    }
  } else if (game.week === 25 && cup.games.length === 34) {
    body = '晋级八强 · ' + cupQualified(cup).map(nationOf).join('、')
  } else if (game.played && winner) {
    body = nationOf(winner) + '晋级下一轮。'
  }
  if (body) w.news.unshift({ id: 'result:' + game.id, kind: 'match', season: cup.season,
    week: game.week, day: w.day, title: '世界大赛 · ' + worldStage(game.week), body })
}

function settle(w: WorldState, cup: WorldCup, g: WorldGame, score: [number, number]) {
  g.score = score
  if (g.week > 25) {
    const result = decide(w, {
      id: g.id, homeId: g.home, awayId: g.away, homeGoals: score[0], awayGoals: score[1], neutral: true,
    })
    g.winner = result.winnerId
    if (result.extra) g.extra = result.extra
    if (result.penalties) g.penalties = result.penalties
  }
  advanceBracket(cup)
  announce(w, cup, g)
}

export function worldCupDay(w: WorldState, available: boolean, matchDays: number[] = []) {
  const cups = w.office?.worldCups
  if (!cups || nextWorldCup(w.season) !== w.season || !w.international || w.season < w.international.start) return false
  if (cups[0]?.season !== w.season) cups.unshift(cupDraw(w.seed, w.season))
  const date = [3, 6, 7, 5].find(d => !matchDays.includes(d)) ?? 3
  return playRound(w, cups[0], available, date)
}

function playRound(w: WorldState, cup: WorldCup, available: boolean, date: number) {
  let called = false
  for (const g of cup.games) {
    if (g.score || w.international?.live?.fixtureId === g.id) continue
    const day = (w.week - g.week) * 7 + w.day - date
    if (day < 0) break
    if (day === 0 && available && callForWorldCup(w, g)) called = true
    else settle(w, cup, g, background(w, g))
  }
  return called
}

export function finishWorldGame(w: WorldState, report: MatchReport | null) {
  if (!report?.fixtureId.startsWith('national:world:') || report.status !== 'final') return
  const cup = w.office?.worldCups?.[0]
  const g = cup?.games.find(item => item.id === report.fixtureId)
  if (!cup || !g || g.score) return
  const home = nationOf(g.home) === w.players[w.playerId].nationality
  g.played = report.userPlayed && report.userMinutes > 0
  const { homeGoals: a, awayGoals: b } = report
  settle(w, cup, g, home ? [a, b] : [b, a])
}
