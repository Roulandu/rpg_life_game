import { readyWorld } from './matchday'

export function saveV43() {
  const w = readyWorld()
  w.version = 43
  w.engineVersion = '0.55.0'
  delete w.office!.captaincy
  return w
}
