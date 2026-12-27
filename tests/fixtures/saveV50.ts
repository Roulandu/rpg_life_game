import { readyWorld } from './matchday'

export function saveV50() {
  const w = readyWorld(7)
  w.version = 50
  w.engineVersion = '0.62.0'
  delete w.office!.goldenBalls
  return w
}

export function starSeason() {
  const w = readyWorld(7)
  w.week = w.totalWeeks
  w.day = 7
  Object.assign(w.players[w.playerId].seasonStats, {
    appearances: 38, goals: 42, assists: 20, ratingCount: 38, ratingSum: 350, minutes: 3420,
  })
  return w
}
