import { readyWorld } from './matchday'

export function saveV55() {
  const w = readyWorld()
  w.version = 55
  w.engineVersion = '0.67.0'
  delete w.office!.fame
  return w
}
