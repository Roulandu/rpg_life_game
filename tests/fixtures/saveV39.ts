import { readyWorld } from './matchday'

export function saveV39() {
  const w = readyWorld(42)
  w.version = 39
  w.engineVersion = '0.50.0'
  delete w.office!.rival
  return w
}
