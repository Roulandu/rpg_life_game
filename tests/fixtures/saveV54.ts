import { readyWorld } from './matchday'

export function saveV54() {
  const w = readyWorld()
  w.version = 54
  w.engineVersion = '0.66.0'
  delete w.office!.family
  return w
}
