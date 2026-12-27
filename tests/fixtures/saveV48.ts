import { readyWorld } from './matchday'

export function saveV48() {
  const w = readyWorld()
  w.version = 48
  w.engineVersion = '0.60.0'
  delete w.office!.souvenirs
  return w
}
