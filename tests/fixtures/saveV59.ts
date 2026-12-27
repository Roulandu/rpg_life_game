import { readyWorld } from './matchday'

export function saveV59() {
  const w = readyWorld()
  w.version = 59
  w.engineVersion = '0.71.0'
  delete w.office!.farewells
  return w
}
