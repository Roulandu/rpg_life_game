import { readyWorld } from './matchday'

export function saveV51() {
  const w = readyWorld(42)
  w.version = 51
  w.engineVersion = '0.63.0'
  delete w.office!.worldCups
  return w
}

export function worldYear(seed = 42) {
  const w = readyWorld(seed)
  w.season = 2029
  const p = w.players[w.playerId]
  p.age = 25
  p.birthYear = w.season - p.age
  return w
}
