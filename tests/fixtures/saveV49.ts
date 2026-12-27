import { readyWorld } from './matchday'

export function saveV49() {
  const w = readyWorld(93)
  w.version = 49
  w.engineVersion = '0.61.0'
  delete w.office!.matchBalls
  return w
}
